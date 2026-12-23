'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { authApi } from './api';
import {
  LOADING_STATE,
  SessionManager,
  type LockRunner,
  type SessionChannel,
  type SessionState,
} from './session';

const SessionContext = createContext<SessionManager | null>(null);

function browserLocks(): LockRunner | null {
  if (typeof navigator === 'undefined' || !navigator.locks) return null;
  return (name, task) => navigator.locks.request(name, () => task());
}

function browserChannel(): (SessionChannel & { close(): void }) | null {
  if (typeof BroadcastChannel === 'undefined') return null;
  return new BroadcastChannel('pmt-admin-session') as unknown as SessionChannel & { close(): void };
}

/** The dashboard login for everything below it (one manager per page load). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [manager] = useState(
    () =>
      new SessionManager({
        refresh: authApi.refresh,
        logout: authApi.logout,
        locks: browserLocks(),
      }),
  );
  useEffect(() => {
    const channel = browserChannel();
    manager.attachChannel(channel);
    void manager.start();
    return () => {
      manager.attachChannel(null);
      channel?.close();
    };
  }, [manager]);
  return <SessionContext.Provider value={manager}>{children}</SessionContext.Provider>;
}

export function useSessionManager(): SessionManager {
  const manager = useContext(SessionContext);
  if (!manager) throw new Error('useSessionManager must be used inside <SessionProvider>');
  return manager;
}

/** The current login state; re-renders when it changes. "loading" during server rendering. */
export function useSession(): SessionState {
  const manager = useSessionManager();
  return useSyncExternalStore(manager.subscribe, manager.getState, () => LOADING_STATE);
}
