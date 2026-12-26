import { describe, expect, it } from 'vitest';
import { nearestSlide, wrapIndex } from './hero-carousel';

describe('wrapIndex', () => {
  it('goes round at both ends', () => {
    expect(wrapIndex(3, 3)).toBe(0);
    expect(wrapIndex(-1, 3)).toBe(2);
    expect(wrapIndex(1, 3)).toBe(1);
    expect(wrapIndex(5, 0)).toBe(0);
  });
});

describe('nearestSlide', () => {
  it('picks the slide that fills most of the track, never one that does not exist', () => {
    expect(nearestSlide(0, 1000, 3)).toBe(0);
    expect(nearestSlide(1400, 1000, 3)).toBe(1);
    expect(nearestSlide(1600, 1000, 3)).toBe(2);
    expect(nearestSlide(9000, 1000, 3)).toBe(2);
    expect(nearestSlide(-50, 1000, 3)).toBe(0);
    expect(nearestSlide(500, 0, 3)).toBe(0);
  });
});
