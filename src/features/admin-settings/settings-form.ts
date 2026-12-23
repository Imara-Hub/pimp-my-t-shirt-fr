import { z } from 'zod';
import type { ShopSettingsFieldsFragment } from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import {
  asInput,
  zLocalized,
  zOptionalLocalized,
  zOptionalText,
  zOptionalWhole,
  zWhole,
} from '@/lib/form/zod';

/** An optional email: '' becomes null (removes it). */
const zOptionalEmail = (t: FormTexts) =>
  z
    .string()
    .trim()
    .max(200, t.tooLong)
    .refine((v) => v === '' || z.email().safeParse(v).success, t.invalidEmail)
    .transform((v) => (v === '' ? null : v));

/** The shop settings form; the limits are the API's. Phones may be typed in local form. */
export const settingsSchema = (t: FormTexts) =>
  z.object({
    name: zLocalized(t, 100),
    contacts: z.object({
      phone: zOptionalText(t, 30),
      whatsapp: zOptionalText(t, 30),
      email: zOptionalEmail(t),
      instagram: zOptionalText(t, 50),
      tiktok: zOptionalText(t, 50),
    }),
    pickupAddress: zOptionalLocalized(t, 500),
    pickupEnabled: z.boolean(),
    holdMinutes: zWhole(t, { min: 5, max: 60 }),
    depositPercent: zWhole(t, { min: 10, max: 100 }),
    lowStockThreshold: zWhole(t, { min: 0, max: 1000 }),
    payOnDeliveryEnabled: z.boolean(),
    payOnDeliveryMaxAmount: zOptionalWhole(t, { min: 0 }),
    freeDeliveryMinAmount: zOptionalWhole(t, { min: 1 }),
  });

export type SettingsValues = z.input<ReturnType<typeof settingsSchema>>;

export function settingsDefaults(s: ShopSettingsFieldsFragment): SettingsValues {
  return {
    name: { sw: s.name.sw, en: s.name.en },
    contacts: {
      phone: s.contacts.phone ?? '',
      whatsapp: s.contacts.whatsapp ?? '',
      email: s.contacts.email ?? '',
      instagram: s.contacts.instagram ?? '',
      tiktok: s.contacts.tiktok ?? '',
    },
    pickupAddress: { sw: s.pickupAddress?.sw ?? '', en: s.pickupAddress?.en ?? '' },
    pickupEnabled: s.pickupEnabled,
    holdMinutes: asInput(s.holdMinutes),
    depositPercent: asInput(s.depositPercent),
    lowStockThreshold: asInput(s.lowStockThreshold),
    payOnDeliveryEnabled: s.payOnDeliveryEnabled,
    payOnDeliveryMaxAmount: asInput(s.payOnDeliveryMaxAmount),
    freeDeliveryMinAmount: asInput(s.freeDeliveryMinAmount),
  };
}
