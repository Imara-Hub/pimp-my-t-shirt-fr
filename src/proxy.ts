import { NextResponse, type NextRequest } from 'next/server';
import { LOCALE_COOKIE } from '@/i18n/locales';
import {
  ADMIN_ACCESS_COOKIE,
  ADMIN_ACCESS_MAX_AGE,
  ADMIN_BASE_HEADER,
  ADMIN_KEY_PARAM,
  ADMIN_ROUTE,
  adminAccess,
} from '@/lib/admin-path';
import { SHOP_LOCALE_HEADER, shopRouteFor } from '@/lib/shop-path';

/**
 * The dashboard lives at `/admin` but answers 404 until the browser has opened the access link
 * `/admin?key=<ADMIN_ACCESS_KEY>` once (server-only key, never in the browser bundle). The link
 * sets an httpOnly cookie and sends the browser on without the key in the address. This only keeps
 * the dashboard out of sight: the API's login and role checks are the real protection.
 *
 * Every other page is the shop, under `/sw` or `/en`: a path without a language is sent to the
 * buyer's saved language (else Swahili).
 */
export async function proxy(request: NextRequest) {
  // Never trust these headers from outside: only this proxy sets them.
  const headers = new Headers(request.headers);
  headers.delete(ADMIN_BASE_HEADER);
  headers.delete(SHOP_LOCALE_HEADER);

  const access = await adminAccess(
    {
      pathname: request.nextUrl.pathname,
      key: request.nextUrl.searchParams.get(ADMIN_KEY_PARAM),
      cookie: request.cookies.get(ADMIN_ACCESS_COOKIE)?.value,
    },
    process.env.ADMIN_ACCESS_KEY,
  );
  if (access.kind === 'notFound') {
    return NextResponse.rewrite(new URL('/__not-found', request.url), { request: { headers } });
  }
  if (access.kind === 'unlock') {
    const url = request.nextUrl.clone();
    url.searchParams.delete(ADMIN_KEY_PARAM);
    const response = NextResponse.redirect(url, 303);
    response.cookies.set(ADMIN_ACCESS_COOKIE, access.token, {
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
      path: ADMIN_ROUTE,
      maxAge: ADMIN_ACCESS_MAX_AGE,
    });
    // The address with the key must not travel on to another site or sit in a cache.
    response.headers.set('Referrer-Policy', 'no-referrer');
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }
  if (access.kind === 'admin') {
    headers.set(ADMIN_BASE_HEADER, ADMIN_ROUTE);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }

  const shop = shopRouteFor(request.nextUrl.pathname, request.cookies.get(LOCALE_COOKIE)?.value);
  if (shop.kind === 'redirect') {
    const url = request.nextUrl.clone();
    url.pathname = shop.to;
    return NextResponse.redirect(url);
  }
  if (shop.kind === 'shop') headers.set(SHOP_LOCALE_HEADER, shop.locale);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Everything except Next.js files and static assets.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)',
  ],
};
