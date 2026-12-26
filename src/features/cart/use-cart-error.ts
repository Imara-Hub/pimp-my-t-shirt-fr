'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { ApiError, toApiError } from '@/lib/errors';
import { useErrorText } from '@/lib/use-error-text';

/**
 * Error text for cart changes: NOT_ENOUGH_STOCK says how many are left (the only stock number a
 * buyer sees, from the API's `details.available`); every other code is the shared translation.
 */
export function useCartErrorText(): (error: unknown) => string {
  const errorText = useErrorText();
  const t = useTranslations('shop.cart');
  return useCallback(
    (error: unknown) => {
      const err = toApiError(error);
      const left = err instanceof ApiError ? err.details?.available : undefined;
      if (err.code === 'NOT_ENOUGH_STOCK' && typeof left === 'number') {
        return left > 0 ? t('onlyLeft', { count: left }) : t('soldOut');
      }
      return errorText(error);
    },
    [errorText, t],
  );
}
