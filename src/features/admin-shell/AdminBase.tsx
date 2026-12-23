'use client';

import { createContext, useCallback, useContext, type ReactNode } from 'react';

const AdminBaseContext = createContext<string | null>(null);

/** The secret path the dashboard was opened through (given by the server, never bundled). */
export function AdminBaseProvider({ base, children }: { base: string; children: ReactNode }) {
  return <AdminBaseContext.Provider value={base}>{children}</AdminBaseContext.Provider>;
}

/** Turns a dashboard path (`/login`) into a link (`/<secret>/login`). */
export function useAdminHref(): (path: string) => string {
  const base = useContext(AdminBaseContext);
  if (base === null) throw new Error('useAdminHref must be used inside <AdminBaseProvider>');
  return useCallback((path: string) => (path === '/' ? base : `${base}${path}`), [base]);
}
