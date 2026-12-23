import type { ShirtSize } from '@/graphql/generated/graphql';

/** Sizes in display order (as the API lists them). */
export const SIZES: readonly ShirtSize[] = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

/** XXXL is shown as 3XL (GraphQL names cannot start with a digit). */
export function sizeLabel(size: ShirtSize): string {
  return size === 'XXXL' ? '3XL' : size;
}
