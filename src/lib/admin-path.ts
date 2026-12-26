/** Header the proxy sets on dashboard requests that passed the access-key check. */
export const ADMIN_BASE_HEADER = 'x-pmt-admin-base';

/** Where the dashboard lives. */
export const ADMIN_ROUTE = '/admin';

/** Remembers, per browser, that the access link was opened. Holds an HMAC, never the key. */
export const ADMIN_ACCESS_COOKIE = 'pmt_admin_access';

/** The query parameter of the access link: `/admin?key=<ADMIN_ACCESS_KEY>`. */
export const ADMIN_KEY_PARAM = 'key';

/** How long a browser (or the installed app) stays unlocked: 180 days. */
export const ADMIN_ACCESS_MAX_AGE = 60 * 60 * 24 * 180;

export const isAdminPath = (pathname: string): boolean =>
  pathname === ADMIN_ROUTE || pathname.startsWith(`${ADMIN_ROUTE}/`);

/**
 * The cookie value for a key: HMAC-SHA256 of a fixed label with the key, base64url. A new key
 * makes every old cookie worthless, so changing ADMIN_ACCESS_KEY locks every device out.
 */
export async function accessToken(key: string): Promise<string> {
  const enc = new TextEncoder();
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', hmacKey, enc.encode('pmt-admin-access-v1'));
  let bin = '';
  for (const b of new Uint8Array(mac)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Compares in time that does not depend on where the texts differ. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type AdminAccess =
  /** Not a dashboard path: the shop handles it. */
  | { kind: 'pass' }
  /** No key, a wrong key, or no key configured: 404, as if there were no dashboard. */
  | { kind: 'notFound' }
  /** The access link with the right key: remember this browser, then drop the key from the address. */
  | { kind: 'unlock'; token: string }
  /** A browser that opened the access link before. */
  | { kind: 'admin' };

/**
 * What the proxy does with a request. Kept free of Next.js types so it can be tested on its own.
 * Only the link with the key unlocks a browser; afterwards its cookie is enough. This only keeps
 * the dashboard out of sight: the API's login and role checks are the real protection.
 */
export async function adminAccess(
  request: { pathname: string; key: string | null; cookie: string | undefined },
  accessKey: string | undefined,
): Promise<AdminAccess> {
  if (!isAdminPath(request.pathname)) return { kind: 'pass' };
  if (!accessKey) return { kind: 'notFound' };
  const expected = await accessToken(accessKey);
  if (request.key !== null) {
    // An empty key cannot be an HMAC key (Web Crypto throws): refuse it like any wrong key.
    return request.key !== '' && sameText(await accessToken(request.key), expected)
      ? { kind: 'unlock', token: expected }
      : { kind: 'notFound' };
  }
  return request.cookie !== undefined && sameText(request.cookie, expected)
    ? { kind: 'admin' }
    : { kind: 'notFound' };
}
