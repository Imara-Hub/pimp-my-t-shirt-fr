'use client';

import { useFormatter } from 'next-intl';
import { useCallback } from 'react';

/** A date and time from the API (UTC), shown in the shop's time zone (Africa/Dar_es_Salaam). */
export function useDateTime(): (iso: string | null | undefined) => string {
  const format = useFormatter();
  return useCallback(
    (iso) =>
      iso ? format.dateTime(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' }) : '',
    [format],
  );
}

/** A whole number with thousands separators (stock counts, units). */
export function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);
}
