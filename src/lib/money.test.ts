import { describe, expect, it } from 'vitest';
import { formatTzs } from './money';

describe('formatTzs', () => {
  it('shows whole TZS with thousands separators', () => {
    expect(formatTzs(25_000)).toBe('25,000 TSh');
    expect(formatTzs(0)).toBe('0 TSh');
    expect(formatTzs(1_250_500)).toBe('1,250,500 TSh');
  });

  it('refuses anything that is not a whole number (money never has decimals)', () => {
    expect(() => formatTzs(10.5)).toThrow();
    expect(() => formatTzs(Number.NaN)).toThrow();
  });
});
