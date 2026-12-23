'use client';

import { useQuery } from '@apollo/client/react';
import { Box, Input, Link, Stack, Table } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EmptyText } from '@/components/admin/EmptyText';
import { LoadMore } from '@/components/admin/LoadMore';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { CustomersDocument } from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useDebounced } from '@/lib/use-debounced';

/** Buyers, most recent first. Search: a phone number (any local form) or part of a name. */
export function CustomerList() {
  const t = useTranslations('customers');
  const tu = useTranslations('ui');
  const href = useAdminHref();
  const dateTime = useDateTime();
  const [search, setSearch] = useState('');
  const query = useDebounced(search.trim());
  const { data, error, refetch, fetchMore } = useQuery(CustomersDocument, {
    variables: { first: 20, search: query || undefined },
  });
  const list = data?.customers;
  return (
    <Stack gap="4">
      <PageHeader title={t('title')} intro={t('intro')} />
      <Input
        size="sm"
        maxW="md"
        type="search"
        placeholder={t('searchPlaceholder')}
        aria-label={tu('search')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {!list ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : list.edges.length === 0 ? (
        <EmptyText>{query ? t('noMatch') : t('empty')}</EmptyText>
      ) : (
        <Box>
          <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>{t('name')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('phone')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('orders')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('lastOrder')}</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {list.edges.map(({ node: c }) => (
                  <Table.Row key={c.id}>
                    <Table.Cell>
                      <Link asChild fontWeight="medium">
                        <NextLink href={href(`/customers/${c.id}`)}>{c.name}</NextLink>
                      </Link>
                    </Table.Cell>
                    <Table.Cell>{c.phone}</Table.Cell>
                    <Table.Cell textAlign="end">{formatCount(c.orderCount)}</Table.Cell>
                    <Table.Cell whiteSpace="nowrap">{dateTime(c.lastOrderAt)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
          <LoadMore
            pageInfo={list.pageInfo}
            onMore={(after) => fetchMore({ variables: { after } })}
          />
        </Box>
      )}
    </Stack>
  );
}
