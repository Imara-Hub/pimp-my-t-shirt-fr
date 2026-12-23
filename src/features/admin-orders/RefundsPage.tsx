'use client';

import { useQuery } from '@apollo/client/react';
import { Box, Link, Stack, Tabs, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { EmptyText } from '@/components/admin/EmptyText';
import { LoadMore } from '@/components/admin/LoadMore';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { PaymentIssuesDocument, RefundDueOrdersDocument } from '@/graphql/generated/graphql';
import { OnlinePayments } from './OrderPage';
import { OrdersTable } from './OrdersTable';

/** Money that must go back: orders with a refund due, and payments that never counted. */
export function RefundsPage() {
  const t = useTranslations('refunds');
  return (
    <Stack gap="4">
      <PageHeader title={t('title')} intro={t('intro')} />
      <Tabs.Root defaultValue="orders" variant="line" lazyMount>
        <Tabs.List>
          <Tabs.Trigger value="orders">{t('orders')}</Tabs.Trigger>
          <Tabs.Trigger value="payments">{t('payments')}</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="orders">
          <RefundDueOrders />
        </Tabs.Content>
        <Tabs.Content value="payments">
          <PaymentIssues />
        </Tabs.Content>
      </Tabs.Root>
    </Stack>
  );
}

function RefundDueOrders() {
  const t = useTranslations('refunds');
  const { data, error, refetch, fetchMore } = useQuery(RefundDueOrdersDocument, {
    variables: { first: 20 },
  });
  const list = data?.refundDueOrders;
  if (!list) return <QueryState error={error} onRetry={() => void refetch()} />;
  if (list.edges.length === 0) return <EmptyText>{t('noOrders')}</EmptyText>;
  return (
    <Box>
      <OrdersTable orders={list.edges.map((e) => e.node)} />
      <LoadMore pageInfo={list.pageInfo} onMore={(after) => fetchMore({ variables: { after } })} />
    </Box>
  );
}

function PaymentIssues() {
  const t = useTranslations('refunds');
  const href = useAdminHref();
  const { data, error, refetch, fetchMore } = useQuery(PaymentIssuesDocument, {
    variables: { first: 20 },
  });
  const list = data?.paymentIssues;
  if (!list) return <QueryState error={error} onRetry={() => void refetch()} />;
  if (list.edges.length === 0) return <EmptyText>{t('noPayments')}</EmptyText>;
  // Grouped by order, so each order's link sits above its payments.
  const byOrder = new Map<string, (typeof list.edges)[number]['node'][]>();
  for (const { node } of list.edges) {
    byOrder.set(node.orderId, [...(byOrder.get(node.orderId) ?? []), node]);
  }
  return (
    <Stack gap="4">
      <Text fontSize="sm" color="fg.muted">
        {t('paymentsIntro')}
      </Text>
      {[...byOrder].map(([orderId, payments]) => (
        <Box key={orderId} borderWidth="1px" rounded="md" p="3" bg="bg">
          <Link asChild fontWeight="medium" mb="2">
            <NextLink href={href(`/orders/${orderId}`)}>{t('openOrder')}</NextLink>
          </Link>
          <OnlinePayments payments={payments} />
        </Box>
      ))}
      <LoadMore pageInfo={list.pageInfo} onMore={(after) => fetchMore({ variables: { after } })} />
    </Stack>
  );
}
