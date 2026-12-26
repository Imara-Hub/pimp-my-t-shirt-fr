import { describe, expect, it } from 'vitest';
import { isScrolled } from './header-scroll';

describe('isScrolled', () => {
  it('is false at the top and during overscroll above it', () => {
    expect(isScrolled(0)).toBe(false);
    expect(isScrolled(-30)).toBe(false);
  });

  it('is true once the page moved down', () => {
    expect(isScrolled(1)).toBe(true);
    expect(isScrolled(900)).toBe(true);
  });
});
