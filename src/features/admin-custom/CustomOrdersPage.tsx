'use client';

import { useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  chakra,
  HStack,
  Input,
  LinkBox,
  LinkOverlay,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FigureTile } from '@/components/admin/FigureTile';
import { Money } from '@/components/admin/Money';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { PillFilter } from '@/components/admin/PillFilter';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import {
  CustomOrdersDocument,
  DashboardSummaryDocument,
  type CustomOrderListFieldsFragment,
  type CustomOrderStatus,
} from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { useDebounced } from '@/lib/use-debounced';
import { CUSTOM_PALETTE, CUSTOM_STATUSES, customNextStep } from './custom-rules';

type Filter = CustomOrderStatus | '';

/** Custom DTF orders, newest first (MANAGER, ORDER_STAFF, PRINT_OPERATOR). */
export function CustomOrdersPage({ initialStatus }: { initialStatus?: CustomOrderStatus } = {}) {
  const t = useTranslations('custom');
  const ts = useTranslations('enums.customStatus');
  const [status, setStatus] = useState<Filter>(initialStatus ?? '');
  const [search, setSearch] = useState('');
  const settled = useDebounced(search.trim());
  const { data, error, refetch, fetchMore } = useQuery(CustomOrdersDocument, {
    variables: {
      first: 24,
      filter: { status: status || undefined, search: settled || undefined },
    },
  });
  return (
    <Stack gap="5">
      <PageHeader title={t('title')} intro={t('intro')} />
      <WorkTiles status={status} onStatus={setStatus} />
      <Stack gap="3">
        <PillFilter
          wrap
          label={t('status')}
          value={status}
          onChange={setStatus}
          options={[
            { value: '' as Filter, label: t('allStatuses') },
            ...CUSTOM_STATUSES.map((s) => ({ value: s as Filter, label: ts(s) })),
          ]}
        />
        <Input
          type="search"
          aria-label={t('search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('searchPlaceholder')}
          w={{ base: 'full', md: '80' }}
          rounded="full"
          bg="bg"
        />
      </Stack>
      <PagedList
        connection={data?.customOrders}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(orders) => (
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
            {orders.map((o) => (
              <CustomCard key={o.id} order={o} />
            ))}
          </SimpleGrid>
        )}
      </PagedList>
    </Stack>
  );
}

/** The work waiting at each step (the API's counts); a tile shows its orders. */
function WorkTiles({ status, onStatus }: { status: Filter; onStatus: (s: Filter) => void }) {
  const t = useTranslations('custom.work');
  const { data } = useQuery(DashboardSummaryDocument, {
    variables: { orders: false, manager: false, custom: true },
    fetchPolicy: 'cache-and-network',
  });
  const c = data?.dashboardSummary.customOrders;
  if (!c) return null;
  const tiles: {
    key: 'toQuote' | 'waitingForBuyer' | 'waitingForDeposit' | 'toPrint' | 'printing';
    n: number;
    to: CustomOrderStatus;
    warn?: boolean;
  }[] = [
    { key: 'toQuote', n: c.toQuote, to: 'SUBMITTED', warn: c.toQuote > 0 },
    { key: 'waitingForBuyer', n: c.waitingForBuyer, to: 'QUOTED' },
    { key: 'waitingForDeposit', n: c.waitingForDeposit, to: 'APPROVED' },
    { key: 'toPrint', n: c.toPrint, to: 'APPROVED', warn: c.toPrint > 0 },
    { key: 'printing', n: c.printing, to: 'IN_PRINTING' },
  ];
  return (
    <SimpleGrid columns={{ base: 2, md: 3, xl: 5 }} gap="3">
      {tiles.map((tile) => (
        <chakra.button
          key={tile.key}
          type="button"
          textAlign="start"
          rounded="2xl"
          cursor="pointer"
          focusVisibleRing="outside"
          aria-pressed={status === tile.to}
          onClick={() => onStatus(status === tile.to ? '' : tile.to)}
          transition="transform 0.15s"
          _hover={{ transform: 'translateY(-1px)' }}
        >
          <FigureTile
            label={t(tile.key)}
            value={formatCount(tile.n)}
            tone={tile.warn ? 'warn' : 'plain'}
          />
        </chakra.button>
      ))}
    </SimpleGrid>
  );
}

function CustomCard({ order: o }: { order: CustomOrderListFieldsFragment }) {
  const t = useTranslations('custom');
  const ts = useTranslations('enums.customStatus');
  const href = useAdminHref();
  const text = useLocalized();
  const dateTime = useDateTime();
  const next = customNextStep(o);
  const closed = next === null;
  return (
    <LinkBox
      as="article"
      aria-label={o.number}
      p="5"
      bg="bg"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      shadow="xs"
      opacity={closed ? 0.75 : 1}
      transition="box-shadow 0.2s, transform 0.2s"
      _hover={{ shadow: 'md', transform: 'translateY(-2px)' }}
    >
      <Stack gap="4" h="full">
        <HStack justify="space-between" gap="2">
          <LinkOverlay asChild>
            <NextLink href={href(`/custom-orders/${o.id}`)}>
              <Text fontFamily="mono" fontWeight="bold">
                {o.number}
              </Text>
            </NextLink>
          </LinkOverlay>
          <Badge colorPalette={CUSTOM_PALETTE[o.status]} rounded="full" px="2.5">
            {ts(o.status)}
          </Badge>
        </HStack>
        <Stack gap="0.5">
          <Text fontWeight="bold" fontSize="lg" lineClamp={1}>
            {o.customer.name}
          </Text>
          <Text fontSize="sm" color="fg.muted" lineClamp={1}>
            {text(o.productName)} · {text(o.colourName)}
          </Text>
        </Stack>
        <HStack justify="space-between" align="end" p="3" rounded="xl" bg="bg.subtle">
          <Stack gap="0">
            <Text fontSize="xs" color="fg.muted">
              {t('units')}
            </Text>
            <Text fontWeight="bold">{formatCount(o.units)}</Text>
          </Stack>
          <Stack gap="0" align="end">
            <Text fontSize="xs" color="fg.muted">
              {t('quoteTotal')}
            </Text>
            {o.quote ? (
              <Text fontWeight="black" fontSize="lg">
                <Money amount={o.quote.total} />
              </Text>
            ) : (
              <Text color="fg.muted">{t('noQuote')}</Text>
            )}
          </Stack>
        </HStack>
        <Stack gap="1" mt="auto">
          {next ? (
            <HStack gap="2" fontSize="sm" fontWeight="semibold">
              <Box
                boxSize="2"
                rounded="full"
                bg={`${CUSTOM_PALETTE[o.status]}.solid`}
                aria-hidden="true"
              />
              <Text>{t(`next.${next}`)}</Text>
            </HStack>
          ) : null}
          <HStack justify="space-between" fontSize="xs" color="fg.muted" gap="2" wrap="wrap">
            <Text>{t('sentAt', { at: dateTime(o.createdAt) })}</Text>
            {o.status === 'QUOTED' && o.quote ? (
              <Text>{t('quoteUntil', { at: dateTime(o.quote.expiresAt) })}</Text>
            ) : null}
          </HStack>
        </Stack>
      </Stack>
    </LinkBox>
  );
}
