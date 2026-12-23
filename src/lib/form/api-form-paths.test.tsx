import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import { ApiError } from '@/lib/errors';
import { pathsOf } from './use-api-form';

describe('fields the API refused', () => {
  // Review fix: list items were skipped, so a refused live price was never marked on its field.
  it('every path, inside lists too, named like the API (products.0.livePrice)', () => {
    expect(
      pathsOf({ title: { sw: '', en: '' }, products: [{ livePrice: '1' }, { livePrice: '2' }] }),
    ).toEqual(['title.sw', 'title.en', 'products.0.livePrice', 'products.1.livePrice']);
  });
});

describe('the exact reason (details.why)', () => {
  it('has a message for each reason the live API gives', () => {
    const t = createTranslator({ locale: 'en', messages: en, namespace: 'errors' });
    for (const why of ['NO_PRODUCTS', 'PRODUCT_NOT_PUBLISHED']) {
      expect(t.has(`LIVE_NOT_READY_${why}` as never)).toBe(true);
    }
    expect(new ApiError('LIVE_NOT_READY', 'x', { why: 'NO_PRODUCTS' }).details?.why).toBe(
      'NO_PRODUCTS',
    );
  });
});
