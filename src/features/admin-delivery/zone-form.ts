import { z } from 'zod';
import type { DeliveryZoneFieldsFragment } from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import { asInput, zLocalized, zOptionalLocalized, zOptionalWhole, zWhole } from '@/lib/form/zod';

/** The API's limits for a zone. */
const MAX_FEE = 1_000_000;
const MAX_DAYS = 60;

export const zoneSchema = (t: FormTexts) =>
  z
    .object({
      name: zLocalized(t, 80),
      description: zOptionalLocalized(t, 300),
      fee: zWhole(t, { min: 0, max: MAX_FEE }),
      // Named like the API's fields, so a refused field is marked under its input.
      estimatedDays: z.object({
        min: zWhole(t, { min: 0, max: MAX_DAYS }),
        max: zWhole(t, { min: 0, max: MAX_DAYS }),
      }),
      active: z.boolean(),
      payOnDelivery: z.boolean(),
      sortOrder: zOptionalWhole(t, { min: 0, max: 10_000 }).transform((n) => n ?? 0),
    })
    .superRefine((v, ctx) => {
      if (v.estimatedDays.max < v.estimatedDays.min) {
        ctx.addIssue({
          code: 'custom',
          path: ['estimatedDays', 'max'],
          message: t.minNumber(v.estimatedDays.min),
        });
      }
    });

export type ZoneValues = z.input<ReturnType<typeof zoneSchema>>;

export function zoneDefaults(zone?: DeliveryZoneFieldsFragment): ZoneValues {
  return {
    name: { sw: zone?.name.sw ?? '', en: zone?.name.en ?? '' },
    description: { sw: zone?.description?.sw ?? '', en: zone?.description?.en ?? '' },
    fee: asInput(zone?.fee),
    estimatedDays: {
      min: asInput(zone?.estimatedDays.min ?? 1),
      max: asInput(zone?.estimatedDays.max ?? 2),
    },
    active: zone?.active ?? true,
    payOnDelivery: zone?.payOnDelivery ?? true,
    sortOrder: asInput(zone?.sortOrder),
  };
}
