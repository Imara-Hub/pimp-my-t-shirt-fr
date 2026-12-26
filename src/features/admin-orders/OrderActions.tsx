'use client';

import { useMutation } from '@apollo/client/react';
import { Button, HStack, Stack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormAlert } from '@/components/FormAlert';
import { useCan } from '@/features/admin-shell/use-staff';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import {
  UpdateOrderStatusDocument,
  type OrderFieldsFragment,
  type StaffOrderStatus,
} from '@/graphql/generated/graphql';
import { useApiAction } from '@/lib/form/use-api-form';
import { CancelDialog, CollectDialog, CourierDialog, RefundDialog } from './OrderDialogs';
import { canCancel, canCollect, restockLeft, staffMoves } from './order-rules';
import { RestockDialog } from './RestockDialog';

type Open = 'ship' | 'collect' | 'cancel' | 'refund' | 'restock' | null;

/**
 * The order's next steps: only the status changes the API allows for this order (and its delivery
 * method), plus money, cancel, refund and restock where they apply. The API checks everything
 * again and its refusal (e.g. NOT_FULLY_PAID) is shown here.
 */
export function OrderActions({ order }: { order: OrderFieldsFragment }) {
  const t = useTranslations('orders.actions');
  const ts = useTranslations('enums.orderStatus');
  const can = useCan();
  const withCost = useWithCost();
  const [move] = useMutation(UpdateOrderStatusDocument);
  const action = useApiAction();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const moves = staffMoves(order.status, order.delivery.method);
  const restock = restockLeft(order).size > 0 && !order.customOrder && can('orders.manage');

  const go = (to: StaffOrderStatus) => {
    if (to === 'SHIPPED') {
      action.clear();
      setOpen('ship');
      return;
    }
    void action.run(
      () => move({ variables: { id: order.id, input: { status: to }, withCost } }),
      t('moved', { status: ts(to) }),
    );
  };

  return (
    <Stack gap="3">
      <HStack gap="2" wrap="wrap">
        {moves.length > 0 || canCollect(order) ? (
          <Text fontSize="sm" fontWeight="semibold" color="fg.muted" me="1">
            {t('next')}
          </Text>
        ) : null}
        {moves.map((to) => (
          <Button
            key={to}
            size="sm"
            rounded="full"
            px="4"
            loading={action.pending}
            onClick={() => go(to)}
          >
            {t(`to.${to}`)}
          </Button>
        ))}
        {canCollect(order) ? (
          <Button size="sm" rounded="full" variant="outline" onClick={() => setOpen('collect')}>
            {t('collect')}
          </Button>
        ) : null}
        {order.paymentStatus === 'REFUND_DUE' && can('orders.refund') ? (
          <Button size="sm" rounded="full" variant="outline" onClick={() => setOpen('refund')}>
            {t('refund')}
          </Button>
        ) : null}
        {restock ? (
          <Button size="sm" rounded="full" variant="outline" onClick={() => setOpen('restock')}>
            {t('restock')}
          </Button>
        ) : null}
        {canCancel(order.status) && can('orders.manage') ? (
          <Button
            size="sm"
            rounded="full"
            variant="outline"
            colorPalette="red"
            onClick={() => setOpen('cancel')}
          >
            {t('cancel')}
          </Button>
        ) : null}
      </HStack>
      {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
      {open === 'ship' ? <CourierDialog order={order} ship open onClose={close} /> : null}
      {open === 'collect' ? <CollectDialog order={order} open onClose={close} /> : null}
      {open === 'cancel' ? <CancelDialog order={order} open onClose={close} /> : null}
      {open === 'refund' ? <RefundDialog target={{ order }} open onClose={close} /> : null}
      {open === 'restock' ? <RestockDialog order={order} open onClose={close} /> : null}
    </Stack>
  );
}
