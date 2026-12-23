import { describe, expect, it } from 'vitest';
import type { FormTexts } from './texts';
import { zOptionalLocalized, zOptionalWhole, zWhole } from './zod';

const t = new Proxy(
  {},
  {
    get: (_o, key) =>
      key === 'minNumber' || key === 'maxNumber'
        ? (n: number) => `${String(key)} ${n}`
        : String(key),
  },
) as FormTexts;

describe('form checks', () => {
  it('money and counts are whole numbers; separators are fine, decimals are not', () => {
    const price = zWhole(t, { min: 1 });
    expect(price.parse('25,000')).toBe(25000);
    expect(price.parse(' 1 500 ')).toBe(1500);
    expect(price.safeParse('10.5').error?.issues[0]?.message).toBe('wholeNumber');
    expect(price.safeParse('0').error?.issues[0]?.message).toBe('minNumber 1');
    expect(price.safeParse('').error?.issues[0]?.message).toBe('required');
  });

  it('an optional number left empty is null (the API then uses the default or clears it)', () => {
    const v = zOptionalWhole(t, { min: 1 });
    expect(v.parse('')).toBeNull();
    expect(v.parse('3')).toBe(3);
    expect(v.safeParse('-1').success).toBe(false);
  });

  it('customer text in both languages or neither', () => {
    const d = zOptionalLocalized(t);
    expect(d.parse({ sw: '', en: '' })).toBeNull();
    expect(d.parse({ sw: 'Habari', en: 'Hello' })).toEqual({ sw: 'Habari', en: 'Hello' });
    const half = d.safeParse({ sw: 'Habari', en: '' });
    expect(half.error?.issues[0]).toMatchObject({ path: ['en'], message: 'bothLanguages' });
  });
});
