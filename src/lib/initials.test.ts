import { describe, expect, it } from 'vitest';
import { initials } from './initials';

describe('initials', () => {
  it('takes the first letters of up to two words', () => {
    expect(initials('Rehema Manager')).toBe('RM');
    expect(initials('  neema  juma ally ')).toBe('NJ');
    expect(initials('Asha')).toBe('A');
    expect(initials('')).toBe('');
  });
});
