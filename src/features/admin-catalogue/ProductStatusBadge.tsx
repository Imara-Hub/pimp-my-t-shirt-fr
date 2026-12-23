'use client';

import { Badge } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import type { ProductStatus } from '@/graphql/generated/graphql';
import { PRODUCT_STATUS_PALETTE } from './product-status';

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const t = useTranslations('enums.productStatus');
  return <Badge colorPalette={PRODUCT_STATUS_PALETTE[status]}>{t(status)}</Badge>;
}
