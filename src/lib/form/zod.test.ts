import { describe, expect, it } from 'vitest';
import { fakeFormTexts } from '@/test/form-texts';
import { asLocalizedInput, zLocalized, zOptionalLocalized, zOptionalWhole, zWhole } from './zod';

const t = fakeFormTexts;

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

  it('customer text is typed once and sent for both languages', () => {
    const d = zOptionalLocalized(t);
    expect(d.parse({ sw: '', en: '' })).toBeNull();
    expect(d.parse({ sw: ' Habari ', en: 'old' })).toEqual({ sw: 'Habari', en: 'Habari' });
    const name = zLocalized(t);
    expect(name.parse({ sw: 'Lion Tee', en: '' })).toEqual({ sw: 'Lion Tee', en: 'Lion Tee' });
    expect(name.safeParse({ sw: ' ', en: 'Lion Tee' }).error?.issues[0]?.message).toBe('required');
    expect(asLocalizedInput({ sw: '', en: 'Only English' })).toEqual({
      sw: 'Only English',
      en: 'Only English',
      shown: 'Only English',
    });
  });

  it('an old text saved again unchanged keeps its English; a changed one is sent for both', () => {
    const name = zLocalized(t);
    const saved = asLocalizedInput({ sw: 'Fulana ya Simba', en: 'Lion Tee' });
    expect(name.parse(saved)).toEqual({ sw: 'Fulana ya Simba', en: 'Lion Tee' });
    expect(name.parse({ ...saved, sw: 'Fulana ya Simba Mpya' })).toEqual({
      sw: 'Fulana ya Simba Mpya',
      en: 'Fulana ya Simba Mpya',
    });
    const d = zOptionalLocalized(t);
    expect(d.parse(asLocalizedInput({ sw: 'Laini', en: 'Soft' }))).toEqual({
      sw: 'Laini',
      en: 'Soft',
    });
    expect(d.parse({ ...asLocalizedInput({ sw: 'Laini', en: 'Soft' }), sw: '' })).toBeNull();
  });
});
