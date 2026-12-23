'use client';

import { useLocale } from 'next-intl';
import { useCallback } from 'react';
import { isLocale } from '@/i18n/locales';

export interface Localized {
  sw: string;
  en: string;
}

/** Customer-facing API text is `{ sw, en }`: this picks the current language. */
export function useLocalized(): (text: Localized | null | undefined) => string {
  const locale = useLocale();
  return useCallback(
    (text) => (text ? text[isLocale(locale) ? locale : 'sw'] || text.sw || text.en : ''),
    [locale],
  );
}
