import { describe, expect, it } from 'vitest';
import { stockChangeSchema } from '@/features/admin-stock/stock-forms';
import type { FormTexts } from '@/lib/form/texts';
import { movePhoto } from './ColourPhotos';
import { PRODUCT_STATUS_NEXT, statusAction } from './product-status';
import { missingSizes } from './variant-forms';

const t = new Proxy(
  {},
  {
    get: (_o, key) =>
      key === 'minNumber' || key === 'maxNumber'
        ? (n: number) => `${String(key)} ${n}`
        : String(key),
  },
) as FormTexts;

describe('catalogue rules', () => {
  it('offers only the status changes the API allows', () => {
    expect(PRODUCT_STATUS_NEXT.DRAFT).toEqual(['PUBLISHED', 'ARCHIVED']);
    expect(PRODUCT_STATUS_NEXT.ARCHIVED).toEqual(['DRAFT']);
    expect(statusAction('ARCHIVED', 'DRAFT')).toBe('restore');
    expect(statusAction('PUBLISHED', 'DRAFT')).toBe('unpublish');
  });

  it('a colour can add only the sizes it does not have', () => {
    const variants = [
      { colourId: 'black', size: 'M' as const },
      { colourId: 'white', size: 'L' as const },
    ];
    expect(missingSizes(variants, 'black')).toEqual(['S', 'L', 'XL', 'XXL', 'XXXL']);
  });

  it('moving a photo swaps it with its neighbour, never past the ends', () => {
    expect(movePhoto(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    expect(movePhoto(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
  });

  it('stock: a count cannot go below what is held; OTHER needs a note; write-off at most what is available', () => {
    const v = { reserved: 2, available: 3 };
    expect(
      stockChangeSchema(t, 'adjust', v).safeParse({
        quantity: '1',
        reason: 'STOCK_COUNT',
        note: '',
      }).error?.issues[0]?.message,
    ).toBe('minNumber 2');
    expect(
      stockChangeSchema(t, 'receive', v).safeParse({ quantity: '4', reason: 'OTHER', note: '' })
        .error?.issues[0],
    ).toMatchObject({ path: ['note'] });
    expect(
      stockChangeSchema(t, 'writeOff', v).safeParse({ quantity: '4', reason: 'DAMAGED', note: '' })
        .error?.issues[0]?.message,
    ).toBe('maxNumber 3');
  });
});
