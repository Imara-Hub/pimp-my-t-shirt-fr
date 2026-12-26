import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales';

/** Header the proxy sets on storefront requests: the language from the path (`/sw/...`, `/en/...`). */
export const SHOP_LOCALE_HEADER = 'x-pmt-shop-locale';

/** Paths that are not shop pages and never get a language prefix. */
const UNPREFIXED = ['/__not-found', '/sitemap.xml', '/robots.txt', '/manifest.webmanifest'];

/**
 * Where a storefront request goes: a shop page in a language, or a redirect that adds the language
 * (the buyer's saved choice, else Swahili). Kept free of Next.js types so it can be tested alone.
 */
export function shopRouteFor(
  pathname: string,
  savedLocale: string | undefined,
): { kind: 'shop'; locale: Locale } | { kind: 'redirect'; to: string } | { kind: 'pass' } {
  const first = pathname.split('/')[1] ?? '';
  if (isLocale(first)) return { kind: 'shop', locale: first };
  if (UNPREFIXED.includes(pathname)) return { kind: 'pass' };
  const locale = isLocale(savedLocale) ? savedLocale : DEFAULT_LOCALE;
  return { kind: 'redirect', to: pathname === '/' ? `/${locale}` : `/${locale}${pathname}` };
}

/** A shop link in a language: `shopHref('sw', '/products')` is `/sw/products`. */
export function shopHref(locale: string, path = ''): string {
  return `/${locale}${path === '/' ? '' : path}`;
}

/** The same page in the other language: `/sw/products?size=L` -> `/en/products?size=L`. */
export function switchLocalePath(pathname: string, search: string, to: Locale): string {
  const rest = pathname.replace(/^\/(sw|en)(?=\/|$)/, '');
  return `/${to}${rest}${search}`;
}
