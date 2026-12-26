import { describe, expect, it } from 'vitest';
import { accessToken, adminAccess } from './admin-path';

const KEY = 'test-only-admin-access-key-0123456789abcdef';

const visit = (pathname: string, key: string | null = null, cookie?: string) =>
  adminAccess({ pathname, key, cookie }, KEY);

describe('adminAccess (the proxy)', () => {
  it('the link with the right key unlocks this browser with an HMAC, never the key itself', async () => {
    const result = await visit('/admin', KEY);
    expect(result).toEqual({ kind: 'unlock', token: await accessToken(KEY) });
    expect(result.kind === 'unlock' && result.token).not.toContain(KEY);
    expect(await visit('/admin/orders', KEY)).toMatchObject({ kind: 'unlock' });
  });

  it('a remembered browser opens every dashboard page', async () => {
    const cookie = await accessToken(KEY);
    expect(await visit('/admin', null, cookie)).toEqual({ kind: 'admin' });
    expect(await visit('/admin/orders', null, cookie)).toEqual({ kind: 'admin' });
  });

  it('no key, a wrong key or a wrong cookie answers 404', async () => {
    expect(await visit('/admin')).toEqual({ kind: 'notFound' });
    expect(await visit('/admin/login', 'wrong-key')).toEqual({ kind: 'notFound' });
    expect(await visit('/admin/login', '')).toEqual({ kind: 'notFound' });
    expect(await visit('/admin', null, 'forged')).toEqual({ kind: 'notFound' });
    expect(
      await visit('/admin', null, await accessToken('an-older-key-0123456789abcdef0123')),
    ).toEqual({ kind: 'notFound' });
  });

  it('a wrong key is refused even from a remembered browser', async () => {
    expect(await visit('/admin', 'wrong-key', await accessToken(KEY))).toEqual({
      kind: 'notFound',
    });
  });

  it('without a configured key the dashboard is closed', async () => {
    expect(
      await adminAccess({ pathname: '/admin', key: KEY, cookie: undefined }, undefined),
    ).toEqual({ kind: 'notFound' });
  });

  it('other paths are the shop', async () => {
    expect(await visit('/')).toEqual({ kind: 'pass' });
    expect(await visit('/administration')).toEqual({ kind: 'pass' });
    expect(await visit('/sw/products', KEY)).toEqual({ kind: 'pass' });
  });
});
