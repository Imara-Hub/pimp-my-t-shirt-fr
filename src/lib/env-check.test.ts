import { describe, expect, it } from 'vitest';
import { checkEnv } from './env-check';

describe('checkEnv', () => {
  const ok = {
    ADMIN_ACCESS_KEY: 'test-only-admin-access-key-0123456789abcdef',
    NEXT_PUBLIC_GRAPHQL_URL: 'http://localhost:4000/graphql',
  };

  it('accepts good settings', () => {
    expect(() => checkEnv(ok)).not.toThrow();
  });

  it('requires a long, link-safe access key', () => {
    for (const ADMIN_ACCESS_KEY of [
      undefined,
      '',
      'too-short-key',
      'has spaces in it and is long enough 0123456789',
      'has+plus/and=signs-that-break-links-0123456789',
    ]) {
      expect(() => checkEnv({ ...ok, ADMIN_ACCESS_KEY }), String(ADMIN_ACCESS_KEY)).toThrow(
        /ADMIN_ACCESS_KEY/,
      );
    }
  });

  it('a build does not need the access key (read only when the app runs), but a bad one is still refused', () => {
    expect(() =>
      checkEnv({ NEXT_PUBLIC_GRAPHQL_URL: ok.NEXT_PUBLIC_GRAPHQL_URL }, { building: true }),
    ).not.toThrow();
    expect(() => checkEnv({ ADMIN_ACCESS_KEY: 'short' }, { building: true })).toThrow(
      /ADMIN_ACCESS_KEY/,
    );
    expect(() => checkEnv({}, { building: false })).toThrow(/ADMIN_ACCESS_KEY/);
  });

  it('refuses a GraphQL URL that is not http(s)', () => {
    expect(() => checkEnv({ ...ok, NEXT_PUBLIC_GRAPHQL_URL: 'ftp://x/graphql' })).toThrow(
      /GRAPHQL_URL/,
    );
  });
});
