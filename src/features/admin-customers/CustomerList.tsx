'use client';

import { useQuery } from '@apollo/client/react';
import {
  Avatar,
  Badge,
  Box,
  HStack,
  Input,
  InputGroup,
  Link,
  LinkBox,
  LinkOverlay,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { CustomersDocument, type CustomerFieldsFragment } from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useDebounced } from '@/lib/use-debounced';

/** Buyers, most recent first. Search: a phone number (any local form) or part of a name. */
export function CustomerList() {
  const t = useTranslations('customers');
  const tu = useTranslations('ui');
  const [search, setSearch] = useState('');
  const query = useDebounced(search.trim());
  const { data, error, refetch, fetchMore } = useQuery(CustomersDocument, {
    variables: { first: 20, search: query || undefined },
  });
  const list = data?.customers;
  return (
    <Stack gap="5">
      <PageHeader title={t('title')} intro={t('intro')} />
      <Box bg="bg" rounded="2xl" borderWidth="1px" borderColor="border.muted" shadow="xs" p="3">
        <InputGroup maxW={{ md: 'md' }} startElement={<SearchIcon />}>
          <Input
            rounded="xl"
            type="search"
            placeholder={t('searchPlaceholder')}
            aria-label={tu('search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </InputGroup>
      </Box>
      <PagedList
        connection={list}
        error={error}
        onRetry={() => void refetch()}
        empty={query ? t('noMatch') : t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(nodes) => (
          <>
            <Box hideBelow="md">
              <CustomerTable customers={nodes} />
            </Box>
            <Stack gap="3" hideFrom="md">
              {nodes.map((c) => (
                <CustomerCard key={c.id} c={c} />
              ))}
            </Stack>
          </>
        )}
      </PagedList>
    </Stack>
  );
}

function Returning({ count }: { count: number }) {
  const t = useTranslations('customers');
  if (count < 2) return null;
  return (
    <Badge colorPalette="yellow" variant="subtle" rounded="full" px="2">
      {t('returning')}
    </Badge>
  );
}

function CustomerTable({ customers }: { customers: readonly CustomerFieldsFragment[] }) {
  const t = useTranslations('customers');
  const href = useAdminHref();
  const dateTime = useDateTime();
  return (
    <Table.ScrollArea
      borderWidth="1px"
      borderColor="border.muted"
      rounded="2xl"
      bg="bg"
      shadow="xs"
    >
      <Table.Root size="md" interactive>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>{t('name')}</Table.ColumnHeader>
            <Table.ColumnHeader>{t('phone')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('orders')}</Table.ColumnHeader>
            <Table.ColumnHeader>{t('lastOrder')}</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {customers.map((c) => (
            <Table.Row key={c.id}>
              <Table.Cell>
                <HStack gap="3">
                  <Avatar.Root size="sm" bg="gray.900" color="#ffc53d">
                    <Avatar.Fallback name={c.name} />
                  </Avatar.Root>
                  <Stack gap="0.5">
                    <HStack gap="2">
                      <Link asChild fontWeight="bold">
                        <NextLink href={href(`/customers/${c.id}`)}>{c.name}</NextLink>
                      </Link>
                      <Returning count={c.orderCount} />
                    </HStack>
                    {c.email ? (
                      <Text fontSize="xs" color="fg.muted">
                        {c.email}
                      </Text>
                    ) : null}
                  </Stack>
                </HStack>
              </Table.Cell>
              <Table.Cell fontFamily="mono" fontSize="sm">
                {c.phone}
              </Table.Cell>
              <Table.Cell textAlign="end" fontWeight="semibold">
                {formatCount(c.orderCount)}
              </Table.Cell>
              <Table.Cell whiteSpace="nowrap" fontSize="sm" color="fg.muted">
                {dateTime(c.lastOrderAt)}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}

function CustomerCard({ c }: { c: CustomerFieldsFragment }) {
  const t = useTranslations('customers');
  const href = useAdminHref();
  const dateTime = useDateTime();
  return (
    <LinkBox
      as="article"
      bg="bg"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      shadow="xs"
      p="4"
    >
      <HStack gap="3" align="start">
        <Avatar.Root size="md" bg="gray.900" color="#ffc53d">
          <Avatar.Fallback name={c.name} />
        </Avatar.Root>
        <Stack gap="1" flex="1" minW="0">
          <HStack gap="2" wrap="wrap">
            <LinkOverlay asChild fontWeight="bold">
              <NextLink href={href(`/customers/${c.id}`)}>{c.name}</NextLink>
            </LinkOverlay>
            <Returning count={c.orderCount} />
          </HStack>
          <Text fontSize="sm" fontFamily="mono">
            {c.phone}
          </Text>
          <Text fontSize="xs" color="fg.muted">
            {t('ordersCount', { count: c.orderCount })} · {dateTime(c.lastOrderAt)}
          </Text>
        </Stack>
      </HStack>
    </LinkBox>
  );
}

const SearchIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4" />
  </svg>
);
