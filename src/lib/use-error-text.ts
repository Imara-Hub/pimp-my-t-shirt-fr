'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { ApiError, toApiError, UNKNOWN_ERROR } from './errors';

/**
 * The translated message for an error (messages `errors.<CODE>`), or the general one for a code we
 * have no text for. The one place API error codes become words. When the API says why
 * (`details.why`, e.g. LIVE_NOT_READY + NO_PRODUCTS), the more exact `errors.<CODE>_<WHY>` is used
 * if there is one.
 */
export function useErrorText(): (error: unknown) => string {
  const t = useTranslations('errors');
  // Stable between renders, so it is safe in effect dependencies.
  return useCallback(
    (error: unknown) => {
      const err = toApiError(error);
      const why = err instanceof ApiError ? err.details?.why : undefined;
      const exact = (typeof why === 'string' ? `${err.code}_${why}` : '') as never;
      if (exact && t.has(exact)) return t(exact);
      const code = err.code as never;
      return t.has(code) ? t(code) : t(UNKNOWN_ERROR);
    },
    [t],
  );
}
