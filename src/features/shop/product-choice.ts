import type { ShirtSize, ShopProductQuery } from '@/graphql/generated/graphql';
import { SIZES } from '@/lib/sizes';

export type ShopProductData = NonNullable<ShopProductQuery['product']>;
export type ShopVariant = ShopProductData['variants'][number];

/** The colour to show first: the one in the link if it is on sale, else the first in stock. */
export function initialColourId(product: ShopProductData, requested: string | null): string | null {
  if (requested && product.colours.some((c) => c.id === requested)) return requested;
  const inStock = product.colours.find((c) => colourInStock(product, c.id));
  return (inStock ?? product.colours[0])?.id ?? null;
}

export function colourInStock(product: ShopProductData, colourId: string): boolean {
  return product.variants.some((v) => v.colourId === colourId && v.inStock);
}

/** The product's sizes in display order, each with its variant in this colour (null: not made). */
export function sizesFor(
  product: ShopProductData,
  colourId: string | null,
): { size: ShirtSize; variant: ShopVariant | null }[] {
  return SIZES.filter((s) => product.sizes.includes(s)).map((size) => ({
    size,
    variant: product.variants.find((v) => v.colourId === colourId && v.size === size) ?? null,
  }));
}

/**
 * The price to show, exactly as the API gives it: the chosen size's price, or the product's
 * ("from" when its sizes cost different amounts). Never worked out here.
 */
export function priceToShow(
  product: Pick<ShopProductData, 'price' | 'priceRange' | 'compareAtPrice'>,
  variant: Pick<ShopVariant, 'price' | 'compareAtPrice'> | null,
): { price: number; compareAt: number | null; from: boolean } {
  if (variant)
    return { price: variant.price, compareAt: variant.compareAtPrice ?? null, from: false };
  return {
    price: product.price,
    compareAt: product.compareAtPrice ?? null,
    from: product.priceRange.min !== product.priceRange.max,
  };
}

/** What to tell the buyer about the chosen size (never a number). */
export type Availability = 'IN_STOCK' | 'FEW_LEFT' | 'SOLD_OUT' | 'CHOOSE_SIZE' | 'COLOUR_SOLD_OUT';

export function availabilityOf(
  product: ShopProductData,
  colourId: string | null,
  variant: ShopVariant | null,
): Availability {
  if (variant) return !variant.inStock ? 'SOLD_OUT' : variant.fewLeft ? 'FEW_LEFT' : 'IN_STOCK';
  if (colourId && !colourInStock(product, colourId)) return 'COLOUR_SOLD_OUT';
  return 'CHOOSE_SIZE';
}
