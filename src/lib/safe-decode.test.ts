import { describe, expect, it } from 'vitest';
import { safeDecode } from './safe-decode';

describe('safeDecode', () => {
  it('decodes a path part', () => {
    expect(safeDecode('simba-tee')).toBe('simba-tee');
    expect(safeDecode('fulana%20mpya')).toBe('fulana mpya');
  });

  it('review fix: a broken link is kept as it is instead of failing the page (500)', () => {
    expect(safeDecode('tee%E0%A4%A')).toBe('tee%E0%A4%A');
  });
});
