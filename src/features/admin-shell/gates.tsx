'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { PageSpinner } from '@/components/PageSpinner';
import { useSession } from '@/features/admin-auth/SessionProvider';
import type { SessionState } from '@/features/admin-auth/session';
import { useAdminHref } from './AdminBase';

type Gate = 'guest' | 'staff' | 'passwordChange';

/** Where someone in `state` belongs, or null when they may stay on a `gate` page. */
export function redirectFor(state: SessionState, gate: Gate): string | null {
  if (state.status === 'loading') return null;
  if (state.status === 'signedOut') return gate === 'guest' ? null : '/login';
  const mustChange = state.staff.mustChangePassword;
  if (gate === 'guest') return mustChange ? '/password' : '/';
  if (gate === 'staff' && mustChange) return '/password';
  return null;
}

function SessionGate({ gate, children }: { gate: Gate; children: ReactNode }) {
  const state = useSession();
  const href = useAdminHref();
  const router = useRouter();
  const target = redirectFor(state, gate);
  useEffect(() => {
    if (target) router.replace(href(target));
  }, [target, href, router]);
  if (state.status === 'loading' || target) return <PageSpinner />;
  return <>{children}</>;
}

/** Login and sign-up: only without a session (a logged-in visitor goes on to the dashboard). */
export const GuestOnly = ({ children }: { children: ReactNode }) => (
  <SessionGate gate="guest">{children}</SessionGate>
);

/** Dashboard pages: logged in, and the temporary password already replaced. */
export const StaffOnly = ({ children }: { children: ReactNode }) => (
  <SessionGate gate="staff">{children}</SessionGate>
);

/** The password page: logged in (also while a temporary password must be replaced). */
export const SignedInOnly = ({ children }: { children: ReactNode }) => (
  <SessionGate gate="passwordChange">{children}</SessionGate>
);
