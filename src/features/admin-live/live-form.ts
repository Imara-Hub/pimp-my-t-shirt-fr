import { z } from 'zod';
import type { LiveSessionFieldsFragment } from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import { asInput, zLocalized, zOptionalWhole, zWhole } from '@/lib/form/zod';
import { isoToShopDateTime, shopDateTimeToIso } from '@/lib/shop-dates';
import { MAX_LIVE_PRODUCTS } from './live-rules';

/** A date-and-time input (shop time) -> ISO, or null when empty. */
const zShopDateTime = z
  .string()
  .trim()
  .transform((v) => shopDateTimeToIso(v));

/** The live session form; the limits are the API's. Field names match the API's error paths. */
export const liveSchema = (t: FormTexts) =>
  z
    .object({
      title: zLocalized(t, 120),
      startsAt: zShopDateTime,
      endsAt: zShopDateTime,
      payOnDeliveryEnabled: z.boolean(),
      discountsAllowed: z.boolean(),
      products: z
        .array(
          z.object({
            productId: z.string().min(1, t.pickOne),
            livePrice: zWhole(t, { min: 1 }),
            quantityLimit: zOptionalWhole(t, { min: 0, max: 100_000 }),
            maxPerBuyer: zOptionalWhole(t, { min: 1, max: 1000 }),
          }),
        )
        .min(1, t.pickOne)
        .max(MAX_LIVE_PRODUCTS),
    })
    .superRefine((v, ctx) => {
      if (v.startsAt && v.endsAt && v.endsAt <= v.startsAt) {
        ctx.addIssue({ code: 'custom', path: ['endsAt'], message: t.endAfterStart });
      }
      const seen = new Set<string>();
      v.products.forEach((p, i) => {
        if (p.productId && seen.has(p.productId)) {
          ctx.addIssue({
            code: 'custom',
            path: ['products', i, 'productId'],
            message: t.listedTwice,
          });
        }
        seen.add(p.productId);
      });
    });

export type LiveValues = z.input<ReturnType<typeof liveSchema>>;

export const emptyLiveProduct = (): LiveValues['products'][number] => ({
  productId: '',
  livePrice: '',
  quantityLimit: '',
  maxPerBuyer: '',
});

export function liveDefaults(s?: LiveSessionFieldsFragment): LiveValues {
  return {
    title: { sw: s?.title.sw ?? '', en: s?.title.en ?? '' },
    startsAt: isoToShopDateTime(s?.startsAt),
    endsAt: isoToShopDateTime(s?.endsAt),
    payOnDeliveryEnabled: s?.payOnDeliveryEnabled ?? true,
    discountsAllowed: s?.discountsAllowed ?? false,
    products: s
      ? s.products.map((p) => ({
          productId: p.product.id,
          livePrice: asInput(p.livePrice),
          quantityLimit: asInput(p.quantityLimit),
          maxPerBuyer: asInput(p.maxPerBuyer),
        }))
      : [emptyLiveProduct()],
  };
}
