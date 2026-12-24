'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Field, HStack, Input, Link, Stack, Table, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Money } from '@/components/admin/Money';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { FilterSelect } from '@/components/form/fields';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { CustomOrdersDocument, type CustomOrderStatus } from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { useDebounced } from '@/lib/use-debounced';
import { CUSTOM_PALETTE, CUSTOM_STATUSES } from './custom-rules';

/** Custom DTF orders, newest first (MANAGER, ORDER_STAFF, PRINT_OPERATOR). */
export function CustomOrdersPage({ initialStatus }: { initialStatus?: CustomOrderStatus } = {}) {
  const t = useTranslations('custom');
  const ts = useTranslations('enums.customStatus');
  const href = useAdminHref();
  const text = useLocalized();
  const dateTime = useDateTime();
  const [status, setStatus] = useState<string>(initialStatus ?? '');
  const [search, setSearch] = useState('');
  const settled = useDebounced(search.trim());
  const { data, error, refetch, fetchMore } = useQuery(CustomOrdersDocument, {
    variables: {
      first: 20,
      filter: {
        status: (status || undefined) as CustomOrderStatus | undefined,
        search: settled || undefined,
      },
    },
  });
  return (
    <Stack gap="4">
      <PageHeader title={t('title')} intro={t('intro')} />
      <HStack gap="3" wrap="wrap" align="end">
        <Field.Root w={{ base: 'full', md: '72' }}>
          <Field.Label fontSize="xs">{t('search')}</Field.Label>
          <Input
            size="sm"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPlaceholder')}
          />
        </Field.Root>
        <FilterSelect
          label={t('status')}
          allLabel={t('allStatuses')}
          value={status}
          onChange={setStatus}
          options={CUSTOM_STATUSES.map((s) => ({ value: s, label: ts(s) }))}
        />
      </HStack>
      <PagedList
        connection={data?.customOrders}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(orders) => (
          <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>{t('number')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('buyer')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('shirt')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('units')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('quoteTotal')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('createdAt')}</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {orders.map((o) => (
                  <Table.Row key={o.id}>
                    <Table.Cell>
                      <Link asChild fontWeight="medium" fontFamily="mono">
                        <NextLink href={href(`/custom-orders/${o.id}`)}>{o.number}</NextLink>
                      </Link>
                    </Table.Cell>
                    <Table.Cell>{o.customer.name}</Table.Cell>
                    <Table.Cell>
                      {text(o.productName)} · {text(o.colourName)}
                    </Table.Cell>
                    <Table.Cell textAlign="end">{formatCount(o.units)}</Table.Cell>
                    <Table.Cell textAlign="end">
                      {o.quote ? <Money amount={o.quote.total} /> : <Text color="fg.muted">—</Text>}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={CUSTOM_PALETTE[o.status]}>{ts(o.status)}</Badge>
                    </Table.Cell>
                    <Table.Cell whiteSpace="nowrap">{dateTime(o.createdAt)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}
      </PagedList>
    </Stack>
  );
}
