import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_BASE_HEADER, ADMIN_ROUTE, routeFor } from '@/lib/admin-path';

/**
 * The dashboard lives at the secret ADMIN_PATH (never in the browser bundle). Its real folder
 * `/admin` answers 404 when opened directly. This only keeps the link private: the API's login and
 * role checks are the real protection.
 */
export function proxy(request: NextRequest) {
  const route = routeFor(request.nextUrl.pathname, process.env.ADMIN_PATH);
  // Never trust this header from outside: only this proxy sets it.
  const headers = new Headers(request.headers);
  headers.delete(ADMIN_BASE_HEADER);

  if (route.kind === 'notFound') {
    return NextResponse.rewrite(new URL('/__not-found', request.url), { request: { headers } });
  }
  if (route.kind === 'admin') {
    headers.set(ADMIN_BASE_HEADER, process.env.ADMIN_PATH!);
    const url = request.nextUrl.clone();
    url.pathname = `${ADMIN_ROUTE}${route.rest}`;
    const response = NextResponse.rewrite(url, { request: { headers } });
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Everything except Next.js files and static assets.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt)$).*)',
  ],
};
