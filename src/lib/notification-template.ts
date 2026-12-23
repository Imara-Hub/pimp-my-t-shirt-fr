'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

/** The name of an outbox message's template (ORDER_CONFIRMED...), or the code if it is new. */
export function useNotificationTemplate(): (template: string) => string {
  const t = useTranslations('enums.notificationTemplate');
  return useCallback(
    (template) => {
      const key = template as Parameters<typeof t>[0];
      return t.has(key) ? t(key) : template;
    },
    [t],
  );
}
