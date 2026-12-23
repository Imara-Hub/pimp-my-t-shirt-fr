import { describe, expect, it } from 'vitest';
import { formatPhone } from './phone';

describe('formatPhone', () => {
  it('groups a Tanzanian E.164 number', () => {
    expect(formatPhone('+255712345678')).toBe('+255 712 345 678');
  });

  it('leaves anything else as it is', () => {
    expect(formatPhone('+254712345678')).toBe('+254712345678');
    expect(formatPhone('0712')).toBe('0712');
  });
});
