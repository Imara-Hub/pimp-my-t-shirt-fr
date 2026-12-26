export const LOCALES = ['sw', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
/** Swahili is the default language. */
export const DEFAULT_LOCALE: Locale = 'sw';
/** The chosen language (dashboard; the shop uses /sw and /en paths and remembers the choice here). */
export const LOCALE_COOKIE = 'NEXT_LOCALE';

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

/**
 * The API's language for a page's locale. Anything that is not English is Swahili, so a stray value
 * (Next.js renders a 404 with the placeholder `__NOT-FOUND`) never reaches the API.
 */
export const apiLanguage = (locale: string): 'SW' | 'EN' => (locale === 'en' ? 'EN' : 'SW');

/** Browser only: remembers the chosen language for the next requests (one year). */
export function rememberLocale(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}
