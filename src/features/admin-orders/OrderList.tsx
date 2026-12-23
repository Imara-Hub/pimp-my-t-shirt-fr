'use client';

import { useQuery } from '@apollo/client/react';
import { Box, Field, HStack, Input, Stack } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { EmptyText } from '@/components/admin/EmptyText';
import { LoadMore } from '@/components/admin/LoadMore';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { FilterSelect } from '@/components/form/fields';
import {
  OrdersDocument,
  type DeliveryMethod,
  type OrderChannel,
  type OrderFilter,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from '@/graphql/generated/graphql';
import { shopDayEnd, shopDayStart } from '@/lib/shop-dates';
import { useDebounced } from '@/lib/use-debounced';
import { ORDER_STATUSES, PAYMENT_STATUSES } from './order-rules';
import { OrdersTable } from './OrdersTable';

interface Filters {
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  deliveryMethod: string;
  channel: string;
  from: string;
  to: string;
}
const NO_FILTERS: Filters = {
  status: '',
  paymentStatus: '',
  paymentMethod: '',
  deliveryMethod: '',
  channel: '',
  from: '',
  to: '',
};

/** The API filter for the picked values (dates are shop days, Africa/Dar_es_Salaam). */
export function orderFilter(f: Filters, search: string): OrderFilter {
  return {
    ...(f.status ? { status: [f.status as OrderStatus] } : {}),
    ...(f.paymentStatus ? { paymentStatus: [f.paymentStatus as PaymentStatus] } : {}),
    ...(f.paymentMethod ? { paymentMethod: f.paymentMethod as PaymentMethod } : {}),
    ...(f.deliveryMethod ? { deliveryMethod: f.deliveryMethod as DeliveryMethod } : {}),
    ...(f.channel ? { channel: f.channel as OrderChannel } : {}),
    ...(f.from ? { from: shopDayStart(f.from) } : {}),
    ...(f.to ? { to: shopDayEnd(f.to) } : {}),
    ...(search ? { search } : {}),
  };
}

/** Every order, newest first, with filters and search (number, public code or phone). */
export function OrderList() {
  const t = useTranslations('orders');
  const tu = useTranslations('ui');
  const ts = useTranslations('enums.orderStatus');
  const tp = useTranslations('enums.paymentStatus');
  const tm = useTranslations('enums.paymentMethod');
  const tc = useTranslations('enums.orderChannel');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [search, setSearch] = useState('');
  const query = useDebounced(search.trim());
  const filter = useMemo(() => orderFilter(filters, query), [filters, query]);
  const set = (key: keyof Filters) => (value: string) =>
    setFilters((f) => ({ ...f, [key]: value }));
  const { data, error, refetch, fetchMore } = useQuery(OrdersDocument, {
    variables: { first: 20, filter },
  });
  const list = data?.orders;
  const filtered = Object.keys(filter).length > 0;

  return (
    <Stack gap="4">
      <PageHeader title={t('title')} />
      <Input
        size="sm"
        maxW="md"
        type="search"
        placeholder={t('searchPlaceholder')}
        aria-label={tu('search')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <HStack gap="3" wrap="wrap" align="end">
        <FilterSelect
          label={t('status')}
          allLabel={t('allOf', { what: t('status') })}
          value={filters.status}
          onChange={set('status')}
          options={ORDER_STATUSES.map((s) => ({ value: s, label: ts(s) }))}
        />
        <FilterSelect
          label={t('payment')}
          allLabel={t('allOf', { what: t('payment') })}
          value={filters.paymentStatus}
          onChange={set('paymentStatus')}
          options={PAYMENT_STATUSES.map((s) => ({ value: s, label: tp(s) }))}
        />
        <FilterSelect
          label={t('paymentMethod')}
          allLabel={t('allOf', { what: t('paymentMethod') })}
          value={filters.paymentMethod}
          onChange={set('paymentMethod')}
          options={(['ONLINE', 'PAY_ON_DELIVERY'] as const).map((m) => ({
            value: m,
            label: tm(m),
          }))}
        />
        <FilterSelect
          label={t('deliveryMethod')}
          allLabel={t('allOf', { what: t('deliveryMethod') })}
          value={filters.deliveryMethod}
          onChange={set('deliveryMethod')}
          options={(['DELIVERY', 'PICKUP'] as const).map((m) => ({
            value: m,
            label: t(`method.${m}`),
          }))}
        />
        <FilterSelect
          label={t('channel')}
          allLabel={t('allOf', { what: t('channel') })}
          value={filters.channel}
          onChange={set('channel')}
          options={(['WEB', 'TIKTOK_LIVE'] as const).map((c) => ({ value: c, label: tc(c) }))}
        />
        <DateFilter label={t('from')} value={filters.from} onChange={set('from')} />
        <DateFilter label={t('to')} value={filters.to} onChange={set('to')} />
      </HStack>
      {!list ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : list.edges.length === 0 ? (
        <EmptyText>{filtered ? t('noMatch') : t('empty')}</EmptyText>
      ) : (
        <Box>
          <OrdersTable orders={list.edges.map((e) => e.node)} />
          <LoadMore
            pageInfo={list.pageInfo}
            onMore={(after) => fetchMore({ variables: { after } })}
          />
        </Box>
      )}
    </Stack>
  );
}

function DateFilter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Field.Root w="auto">
      <Field.Label fontSize="xs">{label}</Field.Label>
      <Input size="sm" type="date" value={value} onChange={(e) => onChange(e.target.value)} />
    </Field.Root>
  );
}
