import { describe, expect, it } from 'vitest';
import { fakeFormTexts as t } from '@/test/form-texts';
import { isoToShopDateTime, shopDateTimeToIso } from '@/lib/shop-dates';
import { liveSchema } from './live-form';
import { LIVE_NEXT, liveLinkUrl } from './live-rules';

const product = { productId: 'p1', livePrice: '15,000', quantityLimit: '', maxPerBuyer: '2' };
const values = {
  title: { sw: 'Live ya Ijumaa', en: 'Friday live' },
  startsAt: '2026-12-25T18:00',
  endsAt: '2026-12-25T20:00',
  payOnDeliveryEnabled: true,
  discountsAllowed: false,
  products: [product],
};

describe('live session form', () => {
  it('times are read as shop time; prices in whole TZS; empty limits are no limit', () => {
    const v = liveSchema(t).parse(values);
    expect(v.startsAt).toBe('2026-12-25T15:00:00.000Z');
    expect(v.endsAt).toBe('2026-12-25T17:00:00.000Z');
    expect(v.products[0]).toEqual({
      productId: 'p1',
      livePrice: 15000,
      quantityLimit: null,
      maxPerBuyer: 2,
    });
    expect(liveSchema(t).parse({ ...values, startsAt: '', endsAt: '' })).toMatchObject({
      startsAt: null,
      endsAt: null,
    });
  });

  it('the end comes after the start; a product is listed once; 1 or 2 products', () => {
    const s = liveSchema(t);
    expect(s.safeParse({ ...values, endsAt: '2026-12-25T17:00' }).error?.issues[0]).toMatchObject({
      path: ['endsAt'],
      message: 'endAfterStart',
    });
    expect(s.safeParse({ ...values, products: [product, product] }).error?.issues[0]).toMatchObject(
      {
        path: ['products', 1, 'productId'],
        message: 'listedTwice',
      },
    );
    expect(s.safeParse({ ...values, products: [] }).success).toBe(false);
    expect(
      s.safeParse({
        ...values,
        products: [product, { ...product, productId: 'p2' }, { ...product, productId: 'p3' }],
      }).success,
    ).toBe(false);
    expect(s.safeParse({ ...values, products: [{ ...product, livePrice: '0' }] }).success).toBe(
      false,
    );
  });
});

describe('live rules', () => {
  it('a live session can only end; an ended one can do nothing (the API decides)', () => {
    expect(LIVE_NEXT.LIVE).toEqual(['ENDED']);
    expect(LIVE_NEXT.ENDED).toEqual([]);
    expect(liveLinkUrl('https://shop.example', 'AB12CD')).toBe('https://shop.example/l/AB12CD');
  });

  it('shop time round trip (UTC+3)', () => {
    expect(isoToShopDateTime('2026-12-25T15:00:00.000Z')).toBe('2026-12-25T18:00');
    expect(shopDateTimeToIso(isoToShopDateTime('2026-12-31T22:30:00.000Z'))).toBe(
      '2026-12-31T22:30:00.000Z',
    );
    expect(isoToShopDateTime(null)).toBe('');
  });
});
