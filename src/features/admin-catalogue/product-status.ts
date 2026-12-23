import type { ProductStatus } from '@/graphql/generated/graphql';

/** The status changes the API allows (DRAFT -> PUBLISHED or ARCHIVED, ...). */
export const PRODUCT_STATUS_NEXT: Record<ProductStatus, readonly ProductStatus[]> = {
  DRAFT: ['PUBLISHED', 'ARCHIVED'],
  PUBLISHED: ['DRAFT', 'ARCHIVED'],
  ARCHIVED: ['DRAFT'],
};

/** The button for a change: publish, unpublish (back to draft), archive, restore (to draft). */
export function statusAction(
  from: ProductStatus,
  to: ProductStatus,
): 'publish' | 'unpublish' | 'archive' | 'restore' {
  if (to === 'PUBLISHED') return 'publish';
  if (to === 'ARCHIVED') return 'archive';
  return from === 'ARCHIVED' ? 'restore' : 'unpublish';
}

export const PRODUCT_STATUS_PALETTE: Record<ProductStatus, string> = {
  DRAFT: 'gray',
  PUBLISHED: 'green',
  ARCHIVED: 'orange',
};
