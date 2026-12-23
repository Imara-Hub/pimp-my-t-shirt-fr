import { describe, expect, it } from 'vitest';
import type { SessionState } from '@/features/admin-auth/session';
import { redirectFor } from './gates';

const signedIn = (mustChangePassword: boolean): SessionState =>
  ({
    status: 'signedIn',
    accessToken: 't',
    expiresAt: 0,
    staff: { mustChangePassword },
  }) as SessionState;
const signedOut: SessionState = { status: 'signedOut', reason: null };

describe('redirectFor', () => {
  it('waits while the login is loading', () => {
    expect(redirectFor({ status: 'loading' }, 'staff')).toBeNull();
    expect(redirectFor({ status: 'loading' }, 'guest')).toBeNull();
  });

  it('signed out: dashboard pages go to login, login stays', () => {
    expect(redirectFor(signedOut, 'staff')).toBe('/login');
    expect(redirectFor(signedOut, 'passwordChange')).toBe('/login');
    expect(redirectFor(signedOut, 'guest')).toBeNull();
  });

  it('signed in: login goes to the dashboard', () => {
    expect(redirectFor(signedIn(false), 'guest')).toBe('/');
    expect(redirectFor(signedIn(false), 'staff')).toBeNull();
  });

  it('a temporary password must be replaced before any dashboard page', () => {
    expect(redirectFor(signedIn(true), 'guest')).toBe('/password');
    expect(redirectFor(signedIn(true), 'staff')).toBe('/password');
    expect(redirectFor(signedIn(true), 'passwordChange')).toBeNull();
  });
});
