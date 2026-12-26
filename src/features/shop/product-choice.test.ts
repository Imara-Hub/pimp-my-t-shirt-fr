import { describe, expect, it } from 'vitest';
import {
  availabilityOf,
  initialColourId,
  priceToShow,
  sizesFor,
  type ShopProductData,
} from './product-choice';

const text = (s: string) => ({ sw: s, en: s });
const colour = (id: string) => ({
  id,
  hex: '#000',
  family: 'BLACK' as const,
  name: text(id),
  photos: [],
});
const variant = (
  id: string,
  colourId: string,
  size: 'S' | 'M' | 'L',
  o: Partial<{
    price: number;
    inStock: boolean;
    fewLeft: boolean;
    compareAtPrice: number | null;
  }> = {},
) => ({
  id,
  colourId,
  size,
  price: o.price ?? 20_000,
  compareAtPrice: o.compareAtPrice ?? null,
  inStock: o.inStock ?? true,
  fewLeft: o.fewLeft ?? false,
});

const product: ShopProductData = {
  id: 'p1',
  slug: 'tee',
  name: text('Tee'),
  description: null,
  category: {
    id: 'c1',
    slug: 'plain',
    name: text('Plain'),
    description: null,
    imageUrl: null,
    imageThumbnailUrl: null,
  },
  price: 20_000,
  priceRange: { min: 20_000, max: 24_000 },
  compareAtPrice: 25_000,
  inStock: true,
  onSale: true,
  sizes: ['L', 'S', 'M'],
  colours: [colour('black'), colour('white')],
  variants: [
    variant('b-s', 'black', 'S', { inStock: false }),
    variant('b-m', 'black', 'M', { inStock: false }),
    variant('w-s', 'white', 'S', { fewLeft: true }),
    variant('w-l', 'white', 'L', { price: 24_000 }),
  ],
};

describe('product choice', () => {
  it('opens on the colour in the link, else the first colour in stock', () => {
    expect(initialColourId(product, 'black')).toBe('black');
    expect(initialColourId(product, null)).toBe('white');
    expect(initialColourId(product, 'nope')).toBe('white');
  });

  it('lists sizes in shop order, with the variant of this colour or none', () => {
    expect(sizesFor(product, 'white').map((s) => [s.size, s.variant?.id ?? null])).toEqual([
      ['S', 'w-s'],
      ['M', null],
      ['L', 'w-l'],
    ]);
  });

  it('shows the API price: "from" before a size is chosen, the size price after', () => {
    expect(priceToShow(product, null)).toEqual({ price: 20_000, compareAt: 25_000, from: true });
    expect(priceToShow(product, product.variants[3]!)).toEqual({
      price: 24_000,
      compareAt: null,
      from: false,
    });
    expect(priceToShow({ ...product, priceRange: { min: 20_000, max: 20_000 } }, null).from).toBe(
      false,
    );
  });

  it('says how the chosen size stands, never a number', () => {
    expect(availabilityOf(product, 'white', null)).toBe('CHOOSE_SIZE');
    expect(availabilityOf(product, 'black', null)).toBe('COLOUR_SOLD_OUT');
    expect(availabilityOf(product, 'white', product.variants[2]!)).toBe('FEW_LEFT');
    expect(availabilityOf(product, 'white', product.variants[3]!)).toBe('IN_STOCK');
    expect(availabilityOf(product, 'black', product.variants[0]!)).toBe('SOLD_OUT');
  });
});
