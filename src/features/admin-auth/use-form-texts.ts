'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { PASSWORD_MIN_LENGTH } from './password-rules';
import type { FormTexts } from './form-schemas';

export function useFormTexts(): FormTexts {
  const t = useTranslations('form');
  return useMemo(
    () => ({
      required: t('required'),
      invalidEmail: t('invalidEmail'),
      passwordTooShort: t('passwordTooShort', { min: PASSWORD_MIN_LENGTH }),
      passwordTooLong: t('passwordTooLong'),
      passwordRepeated: t('passwordRepeated'),
      passwordsDiffer: t('passwordsDiffer'),
    }),
    [t],
  );
}
