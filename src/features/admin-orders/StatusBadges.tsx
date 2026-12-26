'use client';

import { Badge, Box } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import type { OrderStatus, PaymentStatus } from '@/graphql/generated/graphql';
import { ORDER_STATUS_PALETTE, PAYMENT_STATUS_PALETTE } from './order-rules';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const t = useTranslations('enums.orderStatus');
  const palette = ORDER_STATUS_PALETTE[status];
  return (
    <Badge colorPalette={palette} rounded="full" px="2.5" py="0.5" gap="1.5">
      <Box boxSize="1.5" rounded="full" bg={`${palette}.solid`} aria-hidden="true" />
      {t(status)}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const t = useTranslations('enums.paymentStatus');
  return (
    <Badge
      colorPalette={PAYMENT_STATUS_PALETTE[status]}
      variant="outline"
      rounded="full"
      px="2.5"
      py="0.5"
    >
      {t(status)}
    </Badge>
  );
}
