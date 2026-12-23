'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { knownText } from './known-text';

/** The name of an outbox message's template (ORDER_CONFIRMED...), or the code if it is new. */
export function useNotificationTemplate(): (template: string) => string {
  const t = useTranslations('enums.notificationTemplate');
  return useCallback((template) => knownText(t, template), [t]);
}
