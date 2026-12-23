'use client';

import { Badge } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import type { OrderStatus, PaymentStatus } from '@/graphql/generated/graphql';
import { ORDER_STATUS_PALETTE, PAYMENT_STATUS_PALETTE } from './order-rules';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const t = useTranslations('enums.orderStatus');
  return <Badge colorPalette={ORDER_STATUS_PALETTE[status]}>{t(status)}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const t = useTranslations('enums.paymentStatus');
  return (
    <Badge colorPalette={PAYMENT_STATUS_PALETTE[status]} variant="outline">
      {t(status)}
    </Badge>
  );
}
