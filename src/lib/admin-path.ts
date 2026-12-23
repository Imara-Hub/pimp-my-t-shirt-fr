/** Header the proxy sets on dashboard requests: the secret path they came through. */
export const ADMIN_BASE_HEADER = 'x-pmt-admin-base';

/** The real route folder of the dashboard. Opened directly it answers 404 (see src/proxy.ts). */
export const ADMIN_ROUTE = '/admin';

/**
 * Where a request goes: the dashboard (through the secret path), 404 (the bare route folder), or
 * on as it is. Kept free of Next.js types so it can be tested on its own.
 */
export function routeFor(
  pathname: string,
  adminPath: string | undefined,
): { kind: 'admin'; rest: string } | { kind: 'notFound' } | { kind: 'pass' } {
  if (pathname === ADMIN_ROUTE || pathname.startsWith(`${ADMIN_ROUTE}/`))
    return { kind: 'notFound' };
  if (adminPath && (pathname === adminPath || pathname.startsWith(`${adminPath}/`))) {
    return { kind: 'admin', rest: pathname.slice(adminPath.length) };
  }
  return { kind: 'pass' };
}
