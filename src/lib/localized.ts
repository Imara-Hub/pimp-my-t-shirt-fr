'use client';

import { useLocale } from 'next-intl';
import { useCallback } from 'react';
import { pickText, type Localized } from './pick-text';

export type { Localized };

/** Customer-facing API text is `{ sw, en }`: this picks the current language. */
export function useLocalized(): (text: Localized | null | undefined) => string {
  const locale = useLocale();
  return useCallback((text) => pickText(text, locale), [locale]);
}
