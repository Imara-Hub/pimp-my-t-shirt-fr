'use client';

import { Badge, Box } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import type { ProductStatus } from '@/graphql/generated/graphql';
import { PRODUCT_STATUS_PALETTE } from './product-status';

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const t = useTranslations('enums.productStatus');
  const palette = PRODUCT_STATUS_PALETTE[status];
  return (
    <Badge colorPalette={palette} rounded="full" px="2.5" py="0.5" gap="1.5" shadow="xs">
      <Box boxSize="1.5" rounded="full" bg={`${palette}.solid`} aria-hidden="true" />
      {t(status)}
    </Badge>
  );
}
