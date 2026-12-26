import { describe, expect, it } from 'vitest';
import { notAvailable, posLocks, printable, stockFromPos } from './pos-rules';

const pos = { code: 'RN1' };

describe('POS locks (the same as the API)', () => {
  it('a product made here: nothing locked', () => {
    expect(posLocks({ pos: null, printBase: null })).toEqual({
      fromPos: false,
      design: false,
      name: false,
      prices: false,
      colourAndSizes: false,
      category: false,
    });
    expect(printable({ pos: null, printBase: null })).toBe(false);
  });

  it('a plain POS shirt: name, prices, colours and sizes locked; designs can be printed on it', () => {
    expect(posLocks({ pos, printBase: null })).toEqual({
      fromPos: true,
      design: false,
      name: true,
      prices: true,
      colourAndSizes: true,
      category: false,
    });
    // Once Settings say where POS Plain / Printed products go, the POS sets the category.
    expect(posLocks({ pos, printBase: null, categoryFromPos: true }).category).toBe(true);
    expect(printable({ pos, printBase: null })).toBe(true);
  });

  it("a printed design: its own name, but prices, colours and sizes are the shirt's", () => {
    expect(posLocks({ pos: null, printBase: { id: 'p1' } })).toEqual({
      fromPos: true,
      design: true,
      name: false,
      prices: true,
      colourAndSizes: true,
      category: false,
    });
    expect(printable({ pos: null, printBase: { id: 'p1' } })).toBe(false);
  });

  it("stock is the POS's for a size with a POS SKU only", () => {
    expect(stockFromPos({ posSku: 'RN1-BLACK-M' })).toBe(true);
    expect(stockFromPos({ posSku: null })).toBe(false);
    expect(stockFromPos({})).toBe(false);
  });

  it('not available when the POS has it off sale (or its plain shirt)', () => {
    expect(notAvailable({ posOffSale: true, pos: null })).toBe(true);
    expect(notAvailable({ posOffSale: false, pos: { onSale: false } })).toBe(true);
    expect(notAvailable({ posOffSale: false, pos: { onSale: true } })).toBe(false);
    expect(notAvailable({})).toBe(false);
  });
});
