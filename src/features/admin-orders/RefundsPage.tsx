'use client';

import { useQuery } from '@apollo/client/react';
import {
  Box,
  HStack,
  Link,
  LinkBox,
  LinkOverlay,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { EmptyText } from '@/components/admin/EmptyText';
import { FigureTile } from '@/components/admin/FigureTile';
import { LoadMore } from '@/components/admin/LoadMore';
import { Money } from '@/components/admin/Money';
import { PageHeader } from '@/components/admin/PageHeader';
import { PagedList } from '@/components/admin/PagedList';
import { PILL_TAB, PILL_TAB_LIST } from '@/components/admin/PillTabs';
import { QueryState } from '@/components/admin/QueryState';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import {
  DashboardSummaryDocument,
  PaymentIssuesDocument,
  RefundDueOrdersDocument,
  type RefundDueOrdersQuery,
} from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { OnlinePayments } from './OrderPage';
import { OrderStatusBadge, PaymentStatusBadge } from './StatusBadges';

type DueOrder = RefundDueOrdersQuery['refundDueOrders']['edges'][number]['node'];

/** Money that must go back: orders with a refund due, and payments that never counted. */
export function RefundsPage() {
  const t = useTranslations('refunds');
  const { data } = useQuery(DashboardSummaryDocument, {
    variables: { orders: false, manager: true, custom: false },
    fetchPolicy: 'cache-and-network',
  });
  const due = data?.dashboardSummary.refundDue;
  return (
    <Stack gap="5">
      <PageHeader title={t('title')} intro={t('intro')} />
      {typeof due === 'number' ? (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap="3">
          <FigureTile
            label={t('dueCount')}
            value={formatCount(due)}
            help={due > 0 ? t('dueHelp') : t('allDone')}
            tone={due > 0 ? 'warn' : 'plain'}
          />
        </SimpleGrid>
      ) : null}
      <Tabs.Root defaultValue="orders" variant="plain" lazyMount>
        <Tabs.List {...PILL_TAB_LIST}>
          <Tabs.Trigger value="orders" {...PILL_TAB}>
            {t('orders')}
          </Tabs.Trigger>
          <Tabs.Trigger value="payments" {...PILL_TAB}>
            {t('payments')}
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="orders" pt="4">
          <RefundDueOrders />
        </Tabs.Content>
        <Tabs.Content value="payments" pt="4">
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
  return (
    <PagedList
      connection={data?.refundDueOrders}
      error={error}
      onRetry={() => void refetch()}
      empty={t('noOrders')}
      onMore={(after) => fetchMore({ variables: { after } })}
    >
      {(nodes) => (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
          {nodes.map((o) => (
            <DueCard key={o.id} order={o} />
          ))}
        </SimpleGrid>
      )}
    </PagedList>
  );
}

/** An order whose money must go back: what the API says was paid and already returned. */
function DueCard({ order: o }: { order: DueOrder }) {
  const t = useTranslations('refunds');
  const tm = useTranslations('enums.paymentMethod');
  const href = useAdminHref();
  const dateTime = useDateTime();
  return (
    <LinkBox
      as="article"
      aria-label={o.number}
      p="5"
      bg="bg"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      borderTopWidth="4px"
      borderTopColor="red.solid"
      shadow="xs"
      transition="box-shadow 0.2s, transform 0.2s"
      _hover={{ shadow: 'md', transform: 'translateY(-2px)' }}
    >
      <Stack gap="4" h="full">
        <HStack justify="space-between" gap="2" wrap="wrap">
          <LinkOverlay asChild>
            <NextLink href={href(`/orders/${o.id}`)}>
              <Text fontFamily="mono" fontWeight="bold">
                {o.number}
              </Text>
            </NextLink>
          </LinkOverlay>
          <OrderStatusBadge status={o.status} />
        </HStack>
        <Stack gap="0.5">
          <Text fontWeight="bold" fontSize="lg" lineClamp={1}>
            {o.customer.name}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {o.customer.phone} · {tm(o.paymentMethod)}
          </Text>
        </Stack>
        <SimpleGrid columns={2} gap="2">
          <Box p="3" rounded="xl" bg="bg.subtle">
            <Text fontSize="xs" color="fg.muted">
              {t('paid')}
            </Text>
            <Text fontWeight="black" fontSize="lg">
              <Money amount={o.amountPaid} />
            </Text>
          </Box>
          <Box p="3" rounded="xl" bg="bg.subtle">
            <Text fontSize="xs" color="fg.muted">
              {t('refunded')}
            </Text>
            <Text fontWeight="black" fontSize="lg">
              <Money amount={o.amountRefunded} />
            </Text>
          </Box>
        </SimpleGrid>
        <HStack justify="space-between" mt="auto" gap="2" wrap="wrap">
          <PaymentStatusBadge status={o.paymentStatus} />
          {o.refundDueAt ? (
            <Text fontSize="xs" color="fg.muted">
              {t('dueSince', { at: dateTime(o.refundDueAt) })}
            </Text>
          ) : null}
        </HStack>
        <Text fontSize="sm" fontWeight="semibold">
          {t('openToRefund')} →
        </Text>
      </Stack>
    </LinkBox>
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
      <Box p="4" rounded="2xl" bg="orange.subtle" color="orange.fg" fontSize="sm">
        {t('paymentsIntro')}
      </Box>
      {[...byOrder].map(([orderId, payments]) => (
        <Box
          as="article"
          key={orderId}
          aria-label={t('issueOf', { count: payments.length })}
          p={{ base: '4', md: '5' }}
          bg="bg"
          rounded="2xl"
          borderWidth="1px"
          borderColor="border.muted"
          shadow="xs"
        >
          <HStack justify="space-between" mb="3" gap="2" wrap="wrap">
            <Text fontSize="sm" color="fg.muted">
              {t('issueOf', { count: payments.length })}
            </Text>
            <Link asChild fontWeight="semibold" fontSize="sm">
              <NextLink href={href(`/orders/${orderId}`)}>{t('openOrder')} →</NextLink>
            </Link>
          </HStack>
          <OnlinePayments payments={payments} />
        </Box>
      ))}
      <LoadMore pageInfo={list.pageInfo} onMore={(after) => fetchMore({ variables: { after } })} />
    </Stack>
  );
}
