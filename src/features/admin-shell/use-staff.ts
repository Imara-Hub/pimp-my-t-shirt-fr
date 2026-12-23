'use client';

import { useCallback } from 'react';
import { useSession } from '@/features/admin-auth/SessionProvider';
import type { SessionStaff } from '@/features/admin-auth/session';
import { can, type Permission } from './permissions';

/** The logged-in staff member (dashboard pages render only when logged in). */
export function useStaff(): SessionStaff {
  const state = useSession();
  if (state.status !== 'signedIn') throw new Error('useStaff needs a logged-in staff member');
  return state.staff;
}

/** `can('catalogue.edit')` for the logged-in staff member. */
export function useCan(): (permission: Permission) => boolean {
  const { role } = useStaff();
  return useCallback((permission: Permission) => can(role, permission), [role]);
}
