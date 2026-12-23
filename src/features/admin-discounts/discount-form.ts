import { z } from 'zod';
import type { DiscountFieldsFragment, DiscountType } from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import { asInput, zOptionalText, zOptionalWhole, zShopDateTime, zWhole } from '@/lib/form/zod';
import { isoToShopDateTime } from '@/lib/shop-dates';

/** The API's code rule (DISCOUNT_CODE_PATTERN): 3-30 letters, digits or dashes, stored upper case. */
export const DISCOUNT_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,29}$/;
export const DISCOUNT_TYPES: readonly DiscountType[] = ['PERCENT', 'FIXED'];

const fields = (t: FormTexts) => ({
  description: zOptionalText(t, 300),
  type: z.enum(DISCOUNT_TYPES as [DiscountType], { message: t.pickOne }),
  value: zWhole(t, { min: 1, max: 1_000_000_000 }),
  startsAt: zShopDateTime,
  endsAt: zShopDateTime,
  minOrderAmount: zOptionalWhole(t, { min: 0 }).transform((n) => n ?? 0),
  maxUses: zOptionalWhole(t, { min: 1, max: 1_000_000 }),
  maxUsesPerPhone: zOptionalWhole(t, { min: 1, max: 1000 }),
  active: z.boolean(),
});

/** The API's rules across fields: a percent is at most 100; the end comes after the start. */
const acrossFields =
  (t: FormTexts) =>
  (
    v: { type: DiscountType; value: number; startsAt: string | null; endsAt: string | null },
    ctx: z.RefinementCtx,
  ) => {
    if (v.type === 'PERCENT' && v.value > 100) {
      ctx.addIssue({ code: 'custom', path: ['value'], message: t.maxNumber(100) });
    }
    if (v.startsAt && v.endsAt && v.endsAt <= v.startsAt) {
      ctx.addIssue({ code: 'custom', path: ['endsAt'], message: t.endAfterStart });
    }
  };

export const newDiscountSchema = (t: FormTexts) =>
  z
    .object({
      code: z
        .string()
        .trim()
        .min(1, t.required)
        .transform((c) => c.toUpperCase())
        .refine((c) => DISCOUNT_CODE_PATTERN.test(c), t.discountCode),
      ...fields(t),
    })
    .superRefine(acrossFields(t));

/** The code itself cannot change. */
export const editDiscountSchema = (t: FormTexts) =>
  z.object(fields(t)).superRefine(acrossFields(t));

export type DiscountValues = z.input<ReturnType<typeof newDiscountSchema>>;

export function discountDefaults(d?: DiscountFieldsFragment): DiscountValues {
  return {
    code: d?.code ?? '',
    description: d?.description ?? '',
    type: d?.type ?? ('' as DiscountType),
    value: asInput(d?.value),
    startsAt: isoToShopDateTime(d?.startsAt),
    endsAt: isoToShopDateTime(d?.endsAt),
    minOrderAmount: d?.minOrderAmount ? asInput(d.minOrderAmount) : '',
    maxUses: asInput(d?.maxUses),
    maxUsesPerPhone: asInput(d?.maxUsesPerPhone),
    active: d?.active ?? true,
  };
}
