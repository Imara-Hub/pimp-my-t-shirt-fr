import { z } from 'zod';
import type { ProductFieldsFragment } from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import { asInput, zLocalized, zOptionalLocalized, zOptionalWhole, zWhole } from '@/lib/form/zod';

export const productSchema = (t: FormTexts) =>
  z
    .object({
      name: zLocalized(t, 120),
      description: zOptionalLocalized(t, 4000),
      categoryId: z.string().min(1, t.required),
      slug: z.string().trim().toLowerCase().max(120, t.tooLong),
      price: zWhole(t, { min: 1 }),
      compareAtPrice: zOptionalWhole(t, { min: 1 }),
      cost: zOptionalWhole(t),
    })
    .superRefine((v, ctx) => {
      if (v.compareAtPrice !== null && v.compareAtPrice <= v.price) {
        ctx.addIssue({ code: 'custom', path: ['compareAtPrice'], message: t.compareAbovePrice });
      }
    });

export type ProductFormInput = z.input<ReturnType<typeof productSchema>>;
export type ProductFormValues = z.output<ReturnType<typeof productSchema>>;

export function productDefaults(p?: ProductFieldsFragment): ProductFormInput {
  return {
    name: { sw: p?.name.sw ?? '', en: p?.name.en ?? '' },
    description: { sw: p?.description?.sw ?? '', en: p?.description?.en ?? '' },
    categoryId: p?.category.id ?? '',
    slug: p?.slug ?? '',
    price: asInput(p?.price),
    compareAtPrice: asInput(p?.compareAtPrice),
    cost: asInput(p?.cost),
  };
}
