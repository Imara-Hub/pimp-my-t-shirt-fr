import { describe, expect, it } from 'vitest';
import { checkEnv } from './env-check';

describe('checkEnv', () => {
  const ok = {
    ADMIN_PATH: '/k7x9-staff',
    NEXT_PUBLIC_GRAPHQL_URL: 'http://localhost:4000/graphql',
  };

  it('accepts good settings', () => {
    expect(() => checkEnv(ok)).not.toThrow();
  });

  it('requires a usable secret dashboard path', () => {
    for (const ADMIN_PATH of [
      undefined,
      '',
      'staff-path-x',
      '/short',
      '/admin-secret',
      '/Has-Caps-123',
      '/sw-dashboard',
    ]) {
      expect(() => checkEnv({ ...ok, ADMIN_PATH }), String(ADMIN_PATH)).toThrow(/ADMIN_PATH/);
    }
  });

  it('a build does not need ADMIN_PATH (read only when the app runs), but a wrong one is still refused (review fix)', () => {
    expect(() =>
      checkEnv({ NEXT_PUBLIC_GRAPHQL_URL: ok.NEXT_PUBLIC_GRAPHQL_URL }, { building: true }),
    ).not.toThrow();
    expect(() => checkEnv({ ADMIN_PATH: '/admin-x-path' }, { building: true })).toThrow(
      /ADMIN_PATH/,
    );
    expect(() => checkEnv({}, { building: false })).toThrow(/ADMIN_PATH/);
  });

  it('refuses a GraphQL URL that is not http(s)', () => {
    expect(() => checkEnv({ ...ok, NEXT_PUBLIC_GRAPHQL_URL: 'ftp://x/graphql' })).toThrow(
      /GRAPHQL_URL/,
    );
  });
});
