'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { PASSWORD_MIN_LENGTH } from '@/features/admin-auth/password-rules';

/** Translations the form checks need (messages `form`). */
export interface FormTexts {
  required: string;
  invalidEmail: string;
  passwordTooShort: string;
  passwordTooLong: string;
  passwordRepeated: string;
  passwordsDiffer: string;
  wholeNumber: string;
  tooLong: string;
  bothLanguages: string;
  hexColour: string;
  compareAbovePrice: string;
  pickOne: string;
  endAfterStart: string;
  listedTwice: string;
  discountCode: string;
  shopLink: string;
  linkForButton: string;
  imageRequired: string;
  minNumber: (min: number) => string;
  minLength: (min: number) => string;
  maxNumber: (max: number) => string;
}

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
      wholeNumber: t('wholeNumber'),
      tooLong: t('tooLong'),
      bothLanguages: t('bothLanguages'),
      hexColour: t('hexColour'),
      compareAbovePrice: t('compareAbovePrice'),
      pickOne: t('pickOne'),
      endAfterStart: t('endAfterStart'),
      listedTwice: t('listedTwice'),
      discountCode: t('discountCode'),
      shopLink: t('shopLink'),
      linkForButton: t('linkForButton'),
      imageRequired: t('imageRequired'),
      minNumber: (min) => t('minNumber', { min }),
      minLength: (min) => t('minLength', { min }),
      maxNumber: (max) => t('maxNumber', { max }),
    }),
    [t],
  );
}
