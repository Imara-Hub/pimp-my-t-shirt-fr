import { describe, expect, it } from 'vitest';
import { apiLanguage } from './locales';

describe('API language', () => {
  it('maps the page locale, and never sends a stray value to the API', () => {
    expect(apiLanguage('en')).toBe('EN');
    expect(apiLanguage('sw')).toBe('SW');
    expect(apiLanguage('__NOT-FOUND')).toBe('SW');
  });
});
