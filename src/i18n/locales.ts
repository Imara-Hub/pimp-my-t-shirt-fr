export const LOCALES = ['sw', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
/** Swahili is the default language. */
export const DEFAULT_LOCALE: Locale = 'sw';
/** The dashboard keeps the chosen language in this cookie (the shop will use /sw and /en paths). */
export const LOCALE_COOKIE = 'NEXT_LOCALE';

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/** Browser only: remembers the chosen language for the next requests (one year). */
export function rememberLocale(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}
