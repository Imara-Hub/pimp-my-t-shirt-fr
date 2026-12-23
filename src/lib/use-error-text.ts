'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { errorCodeOf, UNKNOWN_ERROR } from './errors';

/**
 * The translated message for an error (messages `errors.<CODE>`), or the general one for a code we
 * have no text for. The one place API error codes become words.
 */
export function useErrorText(): (error: unknown) => string {
  const t = useTranslations('errors');
  // Stable between renders, so it is safe in effect dependencies.
  return useCallback(
    (error: unknown) => {
      const code = errorCodeOf(error) as never;
      return t.has(code) ? t(code) : t(UNKNOWN_ERROR);
    },
    [t],
  );
}
