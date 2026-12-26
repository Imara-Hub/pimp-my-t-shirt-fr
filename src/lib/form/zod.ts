import { z } from 'zod';
import { shopDateTimeToIso } from '@/lib/shop-dates';
import type { FormTexts } from './texts';

/** Checks for dashboard forms. Inputs are strings; the schemas turn them into API values. */

export const zText = (t: FormTexts, max = 200) =>
  z.string().trim().min(1, t.required).max(max, t.tooLong);

/** An optional text: '' becomes null (clears the value in the API). */
export const zOptionalText = (t: FormTexts, max = 200) =>
  z
    .string()
    .trim()
    .max(max, t.tooLong)
    .transform((v) => (v === '' ? null : v));

const digits = (v: string) => v.replace(/[\s,]/g, '');
const isWhole = (v: string) => /^\d+$/.test(v);

/** A whole number typed by staff (`25,000` accepted). Money is always whole TZS. */
export const zWhole = (t: FormTexts, { min = 0, max = 1_000_000_000 } = {}) =>
  z
    .string()
    .trim()
    .min(1, t.required)
    .transform(digits)
    .refine(isWhole, t.wholeNumber)
    .transform(Number)
    .refine((n) => n >= min, t.minNumber(min))
    .refine((n) => n <= max, t.maxNumber(max));

/** Like zWhole, but may be left empty: null. */
export const zOptionalWhole = (t: FormTexts, { min = 0, max = 1_000_000_000 } = {}) =>
  z
    .string()
    .trim()
    .transform(digits)
    .refine((v) => v === '' || isWhole(v), t.wholeNumber)
    .transform((v) => (v === '' ? null : Number(v)))
    .refine((n) => n === null || n >= min, t.minNumber(min))
    .refine((n) => n === null || n <= max, t.maxNumber(max));

/**
 * Customer-facing text. The API keeps it in Swahili and English, but staff type it once, in
 * either language (the `sw` field): a new or changed text is sent for both until translation comes.
 * An old text left as it was keeps its saved English (`en`, with the shown text in `shown`).
 */
const bothLanguages = (v: { sw: string; en?: string; shown?: string }) => ({
  sw: v.sw,
  en: v.shown !== undefined && v.sw === v.shown.trim() && v.en ? v.en : v.sw,
});

export const zLocalized = (t: FormTexts, max = 200) =>
  z
    .object({ sw: zText(t, max), en: z.string().optional(), shown: z.string().optional() })
    .transform(bothLanguages);

/** Like zLocalized, but may be left empty: null. */
export const zOptionalLocalized = (t: FormTexts, max = 2000) =>
  z
    .object({
      sw: z.string().trim().max(max, t.tooLong),
      en: z.string().optional(),
      shown: z.string().optional(),
    })
    .transform((v) => (v.sw ? bothLanguages(v) : null));

/**
 * A saved two-language text as the one form field (Swahili, or English when that is all). The
 * saved English rides along so an unchanged text keeps it.
 */
export const asLocalizedInput = (
  v?: { sw: string; en: string } | null,
): { sw: string; en: string; shown: string } => {
  const text = v?.sw || v?.en || '';
  return { sw: text, en: v?.en ?? '', shown: text };
};

/** A number field shown as text (for the form's default values). */
export const asInput = (n: number | null | undefined): string =>
  n === null || n === undefined ? '' : String(n);

/** A date-and-time input in shop time (`2026-12-25T18:00`) -> ISO in UTC, or null when empty. */
export const zShopDateTime = z
  .string()
  .trim()
  .transform((v) => shopDateTimeToIso(v));
