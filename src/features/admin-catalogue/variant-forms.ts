import { z } from 'zod';
import type { ShirtSize, VariantFieldsFragment } from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import { asInput, zOptionalWhole } from '@/lib/form/zod';
import { SIZES } from '@/lib/sizes';

export const addVariantsSchema = (t: FormTexts) =>
  z.object({
    colourId: z.string().min(1, t.required),
    sizes: z.array(z.enum(SIZES as [ShirtSize, ...ShirtSize[]])).min(1, t.pickOne),
    price: zOptionalWhole(t, { min: 1 }),
    compareAtPrice: zOptionalWhole(t, { min: 1 }),
    cost: zOptionalWhole(t),
  });

/** Sizes a colour does not have yet (a colour has each size once). */
export function missingSizes(
  variants: readonly { colourId: string; size: ShirtSize }[],
  colourId: string,
) {
  const taken = new Set(variants.filter((v) => v.colourId === colourId).map((v) => v.size));
  return SIZES.filter((s) => !taken.has(s));
}

/** One variant's own values. Empty means "use the product's" (or the shop's threshold). */
export const variantSchema = (t: FormTexts) =>
  z.object({
    sku: z.string().trim().toUpperCase().min(1, t.required).max(64, t.tooLong),
    price: zOptionalWhole(t, { min: 1 }),
    compareAtPrice: zOptionalWhole(t, { min: 1 }),
    cost: zOptionalWhole(t),
    lowStockThreshold: zOptionalWhole(t, { max: 10_000 }),
  });

export const variantDefaults = (v: VariantFieldsFragment) => ({
  sku: v.sku,
  price: asInput(v.priceOverride),
  compareAtPrice: asInput(v.compareAtPriceOverride),
  cost: asInput(v.costOverride),
  lowStockThreshold: asInput(v.lowStockThresholdOverride),
});
