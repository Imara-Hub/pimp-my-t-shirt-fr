import { describe, expect, it } from 'vitest';
import { zoneSchema } from '@/features/admin-delivery/zone-form';
import { fakeFormTexts as t } from '@/test/form-texts';
import { settingsSchema } from './settings-form';

const settings = {
  name: { sw: 'Pimp My T-shirt', en: 'Pimp My T-shirt' },
  contacts: { phone: '0712 345 678', whatsapp: '', email: '', instagram: '@pimp', tiktok: '' },
  pickupAddress: { sw: '', en: '' },
  pickupEnabled: true,
  holdMinutes: '10',
  depositPercent: '50',
  lowStockThreshold: '3',
  payOnDeliveryEnabled: true,
  payOnDeliveryMaxAmount: '',
  freeDeliveryMinAmount: '100,000',
};

describe('settings form', () => {
  it('empty optional values clear them (null); amounts are whole TZS', () => {
    const v = settingsSchema(t).parse(settings);
    expect(v.contacts).toEqual({
      phone: '0712 345 678',
      whatsapp: null,
      email: null,
      instagram: '@pimp',
      tiktok: null,
    });
    expect(v.pickupAddress).toBeNull();
    expect(v.payOnDeliveryMaxAmount).toBeNull();
    expect(v.freeDeliveryMinAmount).toBe(100000);
  });

  it('the API limits: hold 5-60 minutes, deposit 10-100 %, free delivery from 1 TZS', () => {
    const s = settingsSchema(t);
    expect(s.safeParse({ ...settings, holdMinutes: '4' }).error?.issues[0]?.message).toBe(
      'minNumber 5',
    );
    expect(s.safeParse({ ...settings, depositPercent: '101' }).error?.issues[0]?.message).toBe(
      'maxNumber 100',
    );
    expect(s.safeParse({ ...settings, freeDeliveryMinAmount: '0' }).success).toBe(false);
    expect(
      s.safeParse({ ...settings, contacts: { ...settings.contacts, email: 'not-an-email' } }).error
        ?.issues[0]?.message,
    ).toBe('invalidEmail');
  });
});

describe('delivery zone form', () => {
  const zone = {
    name: { sw: 'Kinondoni', en: 'Kinondoni' },
    description: { sw: '', en: '' },
    fee: '5,000',
    estimatedDays: { min: '1', max: '2' },
    active: true,
    payOnDelivery: true,
    sortOrder: '',
  };

  it('fee in whole TZS; an empty position is 0', () => {
    expect(zoneSchema(t).parse(zone)).toMatchObject({ fee: 5000, sortOrder: 0, description: null });
  });

  it('the latest day cannot come before the earliest', () => {
    const r = zoneSchema(t).safeParse({ ...zone, estimatedDays: { min: '3', max: '1' } });
    expect(r.error?.issues[0]).toMatchObject({
      path: ['estimatedDays', 'max'],
      message: 'minNumber 3',
    });
  });
});
