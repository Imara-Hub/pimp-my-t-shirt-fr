import { describe, expect, it } from 'vitest';
import { isOnSale } from '../shop/PriceTag';
import { variantText } from './LineThumb';

describe('item text', () => {
  const black = { sw: 'Nyeusi', en: 'Black' };
  it('joins colour and size, leaving out what is missing', () => {
    expect(variantText(black, 'XXXL', 'en')).toBe('Black · 3XL');
    expect(variantText(black, null, 'sw')).toBe('Nyeusi');
    expect(variantText(null, 'M', 'en', (s) => `Size ${s}`)).toBe('Size M');
  });
});

describe('on sale', () => {
  it('only when the API gives a higher old price', () => {
    expect(isOnSale(20000, 25000)).toBe(true);
    expect(isOnSale(20000, 20000)).toBe(false);
    expect(isOnSale(20000, null)).toBe(false);
    expect(isOnSale(20000, undefined)).toBe(false);
  });
});
