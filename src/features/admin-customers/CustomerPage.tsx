'use client';

import { useQuery } from '@apollo/client/react';
import { DataList, Stack } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { EmptyText } from '@/components/admin/EmptyText';
import { InfoRow } from '@/components/admin/InfoRow';
import { PageHeader } from '@/components/admin/PageHeader';
import { PageLoading } from '@/components/admin/PageLoading';
import { Section } from '@/components/admin/Section';
import { OrdersTable } from '@/features/admin-orders/OrdersTable';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { CustomerDocument } from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';

/** One buyer: contact details and their newest 50 orders. */
export function CustomerPage({ id }: { id: string }) {
  const t = useTranslations('customers');
  const href = useAdminHref();
  const dateTime = useDateTime();
  const { data, error, refetch } = useQuery(CustomerDocument, { variables: { id } });
  const customer = data?.customer;
  const back = { href: href('/customers'), label: t('title') };
  if (!customer) {
    return (
      <PageLoading title={t('customer')} back={back} error={error} onRetry={() => void refetch()} />
    );
  }
  return (
    <Stack gap="6">
      <PageHeader title={customer.name} back={back} />
      <Section title={t('details')}>
        <DataList.Root orientation="horizontal" size="sm">
          <InfoRow label={t('phone')}>{customer.phone}</InfoRow>
          <InfoRow label={t('email')}>{customer.email ?? '—'}</InfoRow>
          <InfoRow label={t('orders')}>{formatCount(customer.orderCount)}</InfoRow>
          <InfoRow label={t('firstOrder')}>{dateTime(customer.firstOrderAt)}</InfoRow>
          <InfoRow label={t('lastOrder')}>{dateTime(customer.lastOrderAt)}</InfoRow>
        </DataList.Root>
      </Section>
      <Section title={t('orderHistory')}>
        {customer.orders.length === 0 ? (
          <EmptyText>{t('noOrders')}</EmptyText>
        ) : (
          <OrdersTable orders={customer.orders} showCustomer={false} />
        )}
      </Section>
    </Stack>
  );
}
