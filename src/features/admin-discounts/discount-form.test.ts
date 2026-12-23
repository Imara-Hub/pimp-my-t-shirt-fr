import { describe, expect, it } from 'vitest';
import { fakeFormTexts as t } from '@/test/form-texts';
import { editDiscountSchema, newDiscountSchema } from './discount-form';

const values = {
  code: ' karibu-10 ',
  description: '',
  type: 'PERCENT' as const,
  value: '10',
  startsAt: '',
  endsAt: '',
  minOrderAmount: '',
  maxUses: '100',
  maxUsesPerPhone: '1',
  active: true,
};

describe('discount code form', () => {
  it('the code is stored upper case; empty limits are none; no minimum is 0', () => {
    expect(newDiscountSchema(t).parse(values)).toEqual({
      code: 'KARIBU-10',
      description: null,
      type: 'PERCENT',
      value: 10,
      startsAt: null,
      endsAt: null,
      minOrderAmount: 0,
      maxUses: 100,
      maxUsesPerPhone: 1,
      active: true,
    });
  });

  it('the API rules: code pattern, percent at most 100, end after start, limits from 1', () => {
    const s = newDiscountSchema(t);
    const first = (v: object) => s.safeParse({ ...values, ...v }).error?.issues[0];
    expect(first({ code: 'AB' })).toMatchObject({ path: ['code'], message: 'discountCode' });
    expect(first({ code: 'NO SPACES' })).toMatchObject({ path: ['code'] });
    expect(first({ value: '101' })).toMatchObject({ path: ['value'], message: 'maxNumber 100' });
    expect(s.safeParse({ ...values, type: 'FIXED', value: '5,000' }).success).toBe(true);
    expect(first({ startsAt: '2027-01-02T10:00', endsAt: '2027-01-01T10:00' })).toMatchObject({
      path: ['endsAt'],
      message: 'endAfterStart',
    });
    expect(first({ maxUses: '0' })).toMatchObject({ path: ['maxUses'], message: 'minNumber 1' });
    expect(first({ maxUsesPerPhone: '1001' })).toMatchObject({ path: ['maxUsesPerPhone'] });
  });

  it('editing never sends the code', () => {
    expect(editDiscountSchema(t).parse(values)).not.toHaveProperty('code');
  });
});
