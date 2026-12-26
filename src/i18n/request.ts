import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { SHOP_LOCALE_HEADER } from '@/lib/shop-path';
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from './locales';

/**
 * The shop's language comes from its path (`/sw`, `/en`; the proxy passes it on in a header). The
 * dashboard has no language in its path and uses the saved choice (cookie).
 */
export default getRequestConfig(async () => {
  const fromPath = (await headers()).get(SHOP_LOCALE_HEADER);
  const chosen = fromPath ?? (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(chosen) ? chosen : DEFAULT_LOCALE;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: 'Africa/Dar_es_Salaam',
  };
});
