import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import sw from '../../messages/sw.json';

const keysOf = (value: unknown, prefix = ''): string[] =>
  value && typeof value === 'object'
    ? Object.entries(value).flatMap(([k, v]) => keysOf(v, prefix ? `${prefix}.${k}` : k))
    : [prefix];

describe('messages', () => {
  it('Swahili and English have exactly the same keys', () => {
    expect(keysOf(en).sort()).toEqual(keysOf(sw).sort());
  });

  it('no message is empty', () => {
    for (const messages of [sw, en]) {
      for (const key of keysOf(messages)) {
        const text = key
          .split('.')
          .reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], messages);
        expect(typeof text === 'string' && text.trim().length > 0, key).toBe(true);
      }
    }
  });
});
