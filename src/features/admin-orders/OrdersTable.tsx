'use client';

import { Link, Stack, Table, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { Money } from '@/components/admin/Money';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import type { OrderListFieldsFragment } from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { OrderStatusBadge, PaymentStatusBadge } from './StatusBadges';

/** Orders in a table: number (link), date, buyer, status, payment, total and what is still due. */
export function OrdersTable({
  orders,
  showCustomer = true,
}: {
  orders: readonly OrderListFieldsFragment[];
  showCustomer?: boolean;
}) {
  const t = useTranslations('orders');
  const tc = useTranslations('enums.orderChannel');
  const tm = useTranslations('enums.paymentMethod');
  const href = useAdminHref();
  const dateTime = useDateTime();
  return (
    <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>{t('number')}</Table.ColumnHeader>
            <Table.ColumnHeader>{t('placed')}</Table.ColumnHeader>
            {showCustomer ? <Table.ColumnHeader>{t('customer')}</Table.ColumnHeader> : null}
            <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
            <Table.ColumnHeader>{t('payment')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('total')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('due')}</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {orders.map((o) => (
            <Table.Row key={o.id}>
              <Table.Cell>
                <Stack gap="0">
                  <Link asChild fontWeight="medium">
                    <NextLink href={href(`/orders/${o.id}`)}>{o.number}</NextLink>
                  </Link>
                  <Text fontSize="xs" color="fg.muted">
                    {tc(o.channel)} · {t(`method.${o.delivery.method}`)}
                  </Text>
                </Stack>
              </Table.Cell>
              <Table.Cell whiteSpace="nowrap">{dateTime(o.createdAt)}</Table.Cell>
              {showCustomer ? (
                <Table.Cell>
                  <Stack gap="0">
                    <span>{o.customer.name}</span>
                    <Text fontSize="xs" color="fg.muted">
                      {o.customer.phone}
                    </Text>
                  </Stack>
                </Table.Cell>
              ) : null}
              <Table.Cell>
                <OrderStatusBadge status={o.status} />
              </Table.Cell>
              <Table.Cell>
                <Stack gap="1" align="start">
                  <PaymentStatusBadge status={o.paymentStatus} />
                  <Text fontSize="xs" color="fg.muted">
                    {tm(o.paymentMethod)}
                  </Text>
                </Stack>
              </Table.Cell>
              <Table.Cell textAlign="end">
                <Money amount={o.total} />
              </Table.Cell>
              <Table.Cell textAlign="end">
                {o.amountDue > 0 ? <Money amount={o.amountDue} /> : '—'}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}
