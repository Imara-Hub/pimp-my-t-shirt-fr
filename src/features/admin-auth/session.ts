import type { SessionPayload } from './api';
import { ApiError } from '@/lib/errors';

export type SessionStaff = SessionPayload['staff'];

/** Why there is no session: shown on the login page. */
export type SignedOutReason = 'LOGGED_OUT' | 'SESSION_ENDED' | 'SESSION_REUSED' | 'UNREACHABLE';

export type SessionState =
  | { status: 'loading' }
  | { status: 'signedOut'; reason: SignedOutReason | null }
  | { status: 'signedIn'; accessToken: string; expiresAt: number; staff: SessionStaff };

export const LOADING_STATE: SessionState = Object.freeze({ status: 'loading' });

/** API answers to a refresh that mean the login is over (anything else may be a passing problem). */
const ENDED_BY: Record<string, SignedOutReason> = {
  REFRESH_TOKEN_INVALID: 'SESSION_ENDED',
  REFRESH_TOKEN_REUSED: 'SESSION_REUSED',
  ACCOUNT_DISABLED: 'SESSION_ENDED',
  UNAUTHENTICATED: 'SESSION_ENDED',
};

/** Tells the other tabs of this browser about a new token or the end of the login. */
export type SessionMessage =
  { type: 'signedIn'; payload: SessionPayload } | { type: 'signedOut'; reason: SignedOutReason };

export interface SessionChannel {
  postMessage(message: SessionMessage): void;
  onmessage: ((event: MessageEvent<SessionMessage>) => void) | null;
}

/** Runs `task` while holding a browser-wide lock (Web Locks), so tabs never refresh at once. */
export type LockRunner = <T>(name: string, task: () => Promise<T>) => Promise<T>;

export interface SessionDeps {
  refresh: () => Promise<SessionPayload>;
  logout: () => Promise<void>;
  locks?: LockRunner | null;
  channel?: SessionChannel | null;
  now?: () => number;
}

const LOCK_NAME = 'pmt-admin-session';
/** Refresh this long before the access token expires (a quarter of its life if that is shorter). */
const MAX_REFRESH_MARGIN_MS = 60_000;
/** After a refresh failed for a passing reason (offline), try again after this long. */
const RETRY_MS = 15_000;

/**
 * The dashboard login. The access token lives only in memory here; the refresh token is the API's
 * httpOnly cookie. A refresh happens shortly before the token expires, when a request needs a token
 * that is about to expire, and once on page load. Each refresh token works once and sending a used
 * one ends the whole login, so refreshes never overlap: one at a time in this tab (shared promise)
 * and across tabs (Web Locks), and a tab that waited reuses the token another tab just got.
 */
export class SessionManager {
  private state: SessionState = LOADING_STATE;
  private readonly listeners = new Set<() => void>();
  private refreshing: Promise<string | null> | null = null;
  private started: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private margin = MAX_REFRESH_MARGIN_MS;

  private channel: SessionChannel | null = null;

  constructor(private readonly deps: SessionDeps) {
    if (deps.channel) this.attachChannel(deps.channel);
  }

  /**
   * Connects to the other tabs. The provider does this in an effect (not when the manager is made),
   * so a manager React builds and throws away never listens or refreshes.
   */
  attachChannel(channel: SessionChannel | null): void {
    if (this.channel) this.channel.onmessage = null;
    this.channel = channel;
    if (channel) channel.onmessage = (event) => this.receive(event.data);
  }

  getState = (): SessionState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Page load: restores the login from the refresh cookie, if there is one. Runs once. */
  start(): Promise<void> {
    this.started ??= this.refresh(true).then(
      () => undefined,
      () => undefined,
    );
    return this.started;
  }

  /** After login, sign-up or a password change: the API's answer becomes the session. */
  signIn(payload: SessionPayload): void {
    this.adopt(payload);
    this.channel?.postMessage({ type: 'signedIn', payload });
  }

  /** A token for a request, refreshed first if it is about to expire; null when signed out. */
  async getAccessToken(): Promise<string | null> {
    if (this.state.status === 'loading') await this.start();
    const s = this.state;
    if (s.status !== 'signedIn') return null;
    if (s.expiresAt - this.now() > this.margin) return s.accessToken;
    return this.refresh();
  }

  /**
   * A new access token from the refresh cookie (calls at the same time share one refresh). Null
   * when the login is over; throws on a passing problem (offline), keeping the session.
   */
  refresh(initial = false): Promise<string | null> {
    this.refreshing ??= this.runRefresh(initial).finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  /** Logout: ends the login at the API (best effort) and here, in every tab. */
  async signOut(): Promise<void> {
    this.clearTimer();
    await this.locked(async () => {
      try {
        await this.deps.logout();
      } catch {
        // Unreachable API: the cookie stays until it expires, but this browser is signed out.
      }
    });
    this.end('LOGGED_OUT');
  }

  private async runRefresh(initial: boolean): Promise<string | null> {
    const before = this.state.status === 'signedIn' ? this.state.accessToken : null;
    return this.locked(async () => {
      // Another tab may have refreshed (and told us) while this one waited for the lock.
      const s = this.state;
      if (s.status === 'signedIn' && s.accessToken !== before && this.fresh(s.expiresAt)) {
        return s.accessToken;
      }
      if (!initial && s.status === 'signedOut') return null;
      try {
        const payload = await this.deps.refresh();
        this.signIn(payload);
        return payload.accessToken;
      } catch (error) {
        const reason = error instanceof ApiError ? ENDED_BY[error.code] : undefined;
        if (reason) {
          // On page load "no login" is normal, not something to explain.
          this.end(initial ? null : reason);
          return null;
        }
        if (this.state.status === 'loading')
          this.set({ status: 'signedOut', reason: 'UNREACHABLE' });
        else this.schedule(RETRY_MS);
        throw error;
      }
    });
  }

  private locked<T>(task: () => Promise<T>): Promise<T> {
    return this.deps.locks ? this.deps.locks(LOCK_NAME, task) : task();
  }

  private adopt(payload: SessionPayload): void {
    const now = this.now();
    const expiresAt = Date.parse(payload.accessTokenExpiresAt);
    this.margin = Math.min(MAX_REFRESH_MARGIN_MS, Math.max(0, (expiresAt - now) / 4));
    this.set({
      status: 'signedIn',
      accessToken: payload.accessToken,
      expiresAt,
      staff: payload.staff,
    });
    this.schedule(expiresAt - now - this.margin);
  }

  private end(reason: SignedOutReason | null): void {
    this.clearTimer();
    this.set({ status: 'signedOut', reason });
    if (reason) this.channel?.postMessage({ type: 'signedOut', reason });
  }

  private receive(message: SessionMessage): void {
    if (message.type === 'signedIn') this.adopt(message.payload);
    else {
      this.clearTimer();
      this.set({ status: 'signedOut', reason: message.reason });
    }
  }

  private fresh(expiresAt: number): boolean {
    return expiresAt - this.now() > this.margin;
  }

  private schedule(delayMs: number): void {
    this.clearTimer();
    this.timer = setTimeout(
      () => {
        this.timer = null;
        this.refresh().catch(() => undefined);
      },
      Math.max(1_000, delayMs),
    );
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private set(state: SessionState): void {
    this.state = state;
    for (const listener of this.listeners) listener();
  }

  private now(): number {
    return this.deps.now?.() ?? Date.now();
  }
}
