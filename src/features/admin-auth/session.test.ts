import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '@/lib/errors';
import type { SessionPayload } from './api';
import {
  SessionManager,
  type LockRunner,
  type SessionChannel,
  type SessionMessage,
} from './session';

const NOW = Date.parse('2026-12-23T10:00:00Z');
const MINUTE = 60_000;

let n = 0;
function payload(
  lifetimeMs = 15 * MINUTE,
  staff: Partial<SessionPayload['staff']> = {},
): SessionPayload {
  n += 1;
  return {
    accessToken: `token-${n}`,
    accessTokenExpiresAt: new Date(Date.now() + lifetimeMs).toISOString(),
    staff: {
      __typename: 'Staff',
      id: 's1',
      email: 'owner@shop.test',
      name: 'Asha',
      role: 'OWNER',
      status: 'ACTIVE',
      mustChangePassword: false,
      ...staff,
    },
  } as SessionPayload;
}

/** A browser-wide lock: tasks run one after another, like navigator.locks. */
function fakeLock(): LockRunner {
  let tail: Promise<unknown> = Promise.resolve();
  return <T>(_name: string, task: () => Promise<T>) => {
    const run = tail.then(task, task);
    tail = run.catch(() => undefined);
    return run;
  };
}

/** Two tabs' channels connected to each other (delivery is asynchronous, like the real one). */
function channelPair(): [SessionChannel, SessionChannel] {
  const make = (): SessionChannel & { peer?: SessionChannel } => ({
    onmessage: null,
    postMessage(message: SessionMessage) {
      const peer = this.peer;
      queueMicrotask(() => peer?.onmessage?.({ data: message } as MessageEvent<SessionMessage>));
    },
  });
  const a = make();
  const b = make();
  a.peer = b;
  b.peer = a;
  return [a, b];
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

describe('SessionManager', () => {
  it('page load with a refresh cookie: signed in', async () => {
    const first = payload();
    const session = new SessionManager({
      refresh: vi.fn().mockResolvedValue(first),
      logout: vi.fn(),
    });
    await session.start();
    expect(session.getState()).toMatchObject({
      status: 'signedIn',
      accessToken: first.accessToken,
    });
  });

  it('page load without a login: signed out, with nothing to explain', async () => {
    const refresh = vi.fn().mockRejectedValue(new ApiError('REFRESH_TOKEN_INVALID'));
    const session = new SessionManager({ refresh, logout: vi.fn() });
    await session.start();
    expect(session.getState()).toEqual({ status: 'signedOut', reason: null });
  });

  it('page load with the API unreachable: signed out, saying so', async () => {
    const session = new SessionManager({
      refresh: vi.fn().mockRejectedValue(new NetworkError()),
      logout: vi.fn(),
    });
    await session.start();
    expect(session.getState()).toEqual({ status: 'signedOut', reason: 'UNREACHABLE' });
  });

  it('refreshes at the same time share one API call (a refresh token works once)', async () => {
    const refresh = vi.fn().mockResolvedValue(payload());
    const session = new SessionManager({ refresh, logout: vi.fn() });
    const tokens = await Promise.all([session.refresh(), session.refresh(), session.refresh()]);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(new Set(tokens).size).toBe(1);
  });

  it('getAccessToken: the current token while fresh, a refresh just before it expires', async () => {
    const refresh = vi.fn().mockResolvedValueOnce(payload()).mockResolvedValueOnce(payload());
    const session = new SessionManager({ refresh, logout: vi.fn() });
    await session.start();
    const first = await session.getAccessToken();
    expect(refresh).toHaveBeenCalledTimes(1);
    vi.setSystemTime(NOW + 14.5 * MINUTE); // 30 s left: inside the refresh margin
    const second = await session.getAccessToken();
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(second).not.toBe(first);
  });

  it('getAccessToken during page load waits for it', async () => {
    const first = payload();
    const session = new SessionManager({
      refresh: vi.fn().mockResolvedValue(first),
      logout: vi.fn(),
    });
    await expect(session.getAccessToken()).resolves.toBe(first.accessToken);
  });

  it('refreshes by itself shortly before the token expires', async () => {
    const refresh = vi.fn().mockResolvedValueOnce(payload()).mockResolvedValue(payload());
    const session = new SessionManager({ refresh, logout: vi.fn() });
    await session.start();
    await vi.advanceTimersByTimeAsync(13 * MINUTE);
    expect(refresh).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1.1 * MINUTE); // 14 min 6 s: one minute before expiry
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(session.getState()).toMatchObject({ status: 'signedIn' });
  });

  it('a short-lived token is refreshed at three quarters of its life, not in a loop', async () => {
    const refresh = vi
      .fn()
      .mockResolvedValueOnce(payload(MINUTE))
      .mockResolvedValue(payload(MINUTE));
    const session = new SessionManager({ refresh, logout: vi.fn() });
    await session.start();
    await vi.advanceTimersByTimeAsync(40_000);
    expect(refresh).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(6_000);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('a reused refresh token ends the login with that reason, and tells the other tabs', async () => {
    const [mine, other] = channelPair();
    const refresh = vi
      .fn()
      .mockResolvedValueOnce(payload())
      .mockRejectedValue(new ApiError('REFRESH_TOKEN_REUSED'));
    const session = new SessionManager({ refresh, logout: vi.fn(), channel: mine });
    const otherTab = new SessionManager({ refresh: vi.fn(), logout: vi.fn(), channel: other });
    await session.start();
    await expect(session.refresh()).resolves.toBeNull();
    expect(session.getState()).toEqual({ status: 'signedOut', reason: 'SESSION_REUSED' });
    await vi.advanceTimersByTimeAsync(0);
    expect(otherTab.getState()).toEqual({ status: 'signedOut', reason: 'SESSION_REUSED' });
  });

  it('a passing problem during use keeps the login and tries again later', async () => {
    const refresh = vi
      .fn()
      .mockResolvedValueOnce(payload())
      .mockRejectedValueOnce(new NetworkError())
      .mockResolvedValue(payload());
    const session = new SessionManager({ refresh, logout: vi.fn() });
    await session.start();
    await expect(session.refresh()).rejects.toBeInstanceOf(NetworkError);
    expect(session.getState()).toMatchObject({ status: 'signedIn' });
    await vi.advanceTimersByTimeAsync(16_000);
    expect(refresh).toHaveBeenCalledTimes(3);
  });

  it('two tabs needing a refresh at once: the second reuses the first one’s new token', async () => {
    const lock = fakeLock();
    const [a, b] = channelPair();
    const start = payload();
    const tabA = new SessionManager({
      refresh: vi.fn().mockResolvedValue(payload()),
      logout: vi.fn(),
      locks: lock,
      channel: a,
    });
    const refreshB = vi.fn().mockResolvedValue(payload());
    const tabB = new SessionManager({
      refresh: refreshB,
      logout: vi.fn(),
      locks: lock,
      channel: b,
    });
    tabA.signIn(start);
    await vi.advanceTimersByTimeAsync(0); // tab B learns the token
    const [tokenA, tokenB] = await Promise.all([tabA.refresh(), tabB.refresh()]);
    expect(refreshB).not.toHaveBeenCalled();
    expect(tokenB).toBe(tokenA);
  });

  it('logout ends the login here and in other tabs, even when the API cannot be reached', async () => {
    const [mine, other] = channelPair();
    const session = new SessionManager({
      refresh: vi.fn().mockResolvedValue(payload()),
      logout: vi.fn().mockRejectedValue(new NetworkError()),
      channel: mine,
    });
    const otherTab = new SessionManager({ refresh: vi.fn(), logout: vi.fn(), channel: other });
    await session.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(otherTab.getState()).toMatchObject({ status: 'signedIn' });
    await session.signOut();
    await vi.advanceTimersByTimeAsync(0);
    expect(session.getState()).toEqual({ status: 'signedOut', reason: 'LOGGED_OUT' });
    expect(otherTab.getState()).toEqual({ status: 'signedOut', reason: 'LOGGED_OUT' });
  });

  it('tells listeners about every change', async () => {
    const session = new SessionManager({
      refresh: vi.fn().mockResolvedValue(payload()),
      logout: vi.fn(),
    });
    const listener = vi.fn();
    const stop = session.subscribe(listener);
    await session.start();
    expect(listener).toHaveBeenCalled();
    stop();
    listener.mockClear();
    await session.signOut();
    expect(listener).not.toHaveBeenCalled();
  });
});
