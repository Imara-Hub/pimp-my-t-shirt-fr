import { z } from 'zod';
import type { ProductFieldsFragment } from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import {
  asLocalizedInput,
  asInput,
  zLocalized,
  zOptionalLocalized,
  zOptionalWhole,
  zWhole,
} from '@/lib/form/zod';

/**
 * `categoryLocked`: the category comes from the POS, so the form does not ask for it. `saved`: the
 * product's saved price and "was" price; when neither changes, the "was" price is not checked again
 * (as by the API), so a POS price change cannot block saving other fields.
 */
export const productSchema = (
  t: FormTexts,
  options: {
    categoryLocked?: boolean;
    saved?: { price: number; compareAtPrice: number | null };
  } = {},
) =>
  z
    .object({
      name: zLocalized(t, 120),
      description: zOptionalLocalized(t, 4000),
      categoryId: options.categoryLocked ? z.string() : z.string().min(1, t.required),
      slug: z.string().trim().toLowerCase().max(120, t.tooLong),
      price: zWhole(t, { min: 1 }),
      compareAtPrice: zOptionalWhole(t, { min: 1 }),
      cost: zOptionalWhole(t),
      /** Printed designs only. */
      printFee: zOptionalWhole(t),
    })
    .superRefine((v, ctx) => {
      const unchanged =
        options.saved !== undefined &&
        v.price === options.saved.price &&
        v.compareAtPrice === options.saved.compareAtPrice;
      if (!unchanged && v.compareAtPrice !== null && v.compareAtPrice <= v.price) {
        ctx.addIssue({ code: 'custom', path: ['compareAtPrice'], message: t.compareAbovePrice });
      }
    });

export type ProductFormInput = z.input<ReturnType<typeof productSchema>>;
export type ProductFormValues = z.output<ReturnType<typeof productSchema>>;

export function productDefaults(p?: ProductFieldsFragment): ProductFormInput {
  return {
    name: asLocalizedInput(p?.name),
    description: asLocalizedInput(p?.description),
    categoryId: p?.category?.id ?? '',
    slug: p?.slug ?? '',
    price: asInput(p?.price),
    compareAtPrice: asInput(p?.compareAtPrice),
    cost: asInput(p?.cost),
    printFee: asInput(p?.printFee),
  };
}
