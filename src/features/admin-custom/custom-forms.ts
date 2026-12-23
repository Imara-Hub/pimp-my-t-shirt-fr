import { z } from 'zod';
import type { FormTexts } from '@/lib/form/texts';
import { zOptionalText, zOptionalWhole, zText, zWhole } from '@/lib/form/zod';

/** The API's quote limits: whole TZS, a note up to 1000, 1-60 days to approve (default 7). */
export const quoteSchema = (t: FormTexts) =>
  z.object({
    shirtUnitPrice: zWhole(t, { min: 0 }),
    printUnitPrice: zWhole(t, { min: 0 }),
    designFee: zWhole(t, { min: 0 }),
    note: zOptionalText(t, 1000),
    expiresInDays: zOptionalWhole(t, { min: 1, max: 60 }),
    preview: z
      .instanceof(File, { message: t.required })
      .nullable()
      .refine((f) => f !== null, t.required),
  });

export type QuoteValues = z.input<ReturnType<typeof quoteSchema>>;

export const quoteDefaults = (last?: {
  shirtUnitPrice: number;
  printUnitPrice: number;
  designFee: number;
}): QuoteValues => ({
  shirtUnitPrice: last ? String(last.shirtUnitPrice) : '',
  printUnitPrice: last ? String(last.printUnitPrice) : '',
  designFee: last ? String(last.designFee) : '',
  note: '',
  expiresInDays: '',
  preview: null,
});

/** Reject or cancel: a reason the buyer is told (the API's limit, 500). */
export const reasonSchema = (t: FormTexts) => z.object({ reason: zText(t, 500) });
