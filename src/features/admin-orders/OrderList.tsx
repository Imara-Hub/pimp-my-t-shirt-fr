'use client';

import { useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  Collapsible,
  Field,
  Flex,
  HStack,
  Input,
  InputGroup,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useMemo, useState, type ReactNode } from 'react';
import { PagedList } from '@/components/admin/PagedList';
import { FilterSelect } from '@/components/form/fields';
import { useCan } from '@/features/admin-shell/use-staff';
import {
  DashboardSummaryDocument,
  OrdersDocument,
  type DeliveryMethod,
  type OrderChannel,
  type OrderFilter,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from '@/graphql/generated/graphql';
import { formatCount } from '@/lib/format';
import { shopDayEnd, shopDayStart } from '@/lib/shop-dates';
import { useDebounced } from '@/lib/use-debounced';
import { ORDER_STATUS_PALETTE, PAYMENT_STATUSES } from './order-rules';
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

/** The status tabs, in the order work flows through the shop. */
const STATUS_TABS: readonly OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PACKED',
  'SHIPPED',
  'READY_FOR_PICKUP',
  'DELIVERY_FAILED',
  'DELIVERED',
  'PICKED_UP',
  'RETURNED',
  'CANCELLED',
  'EXPIRED',
];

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

/** Every order, newest first: status tabs, search, more filters on demand. */
export function OrderList({ initialStatus }: { initialStatus?: OrderStatus } = {}) {
  const t = useTranslations('orders');
  const tu = useTranslations('ui');
  const tp = useTranslations('enums.paymentStatus');
  const tm = useTranslations('enums.paymentMethod');
  const tc = useTranslations('enums.orderChannel');
  const [filters, setFilters] = useState<Filters>({ ...NO_FILTERS, status: initialStatus ?? '' });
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
  const extra = (
    ['paymentStatus', 'paymentMethod', 'deliveryMethod', 'channel', 'from', 'to'] as const
  ).filter((k) => filters[k] !== '').length;
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <Stack gap="5">
      <Flex justify="space-between" align="end" gap="4" wrap="wrap">
        <Stack gap="1">
          <Text
            fontSize="xs"
            fontWeight="bold"
            letterSpacing="0.14em"
            textTransform="uppercase"
            color="fg.muted"
          >
            {t('eyebrow')}
          </Text>
          <Text
            as="h1"
            fontSize={{ base: '2xl', md: '3xl' }}
            fontWeight="black"
            letterSpacing="-0.02em"
          >
            {t('title')}
          </Text>
        </Stack>
        <Button size="sm" variant="outline" rounded="full" onClick={() => void refetch()}>
          <RefreshIcon />
          {t('refresh')}
        </Button>
      </Flex>

      <StatusTabs value={filters.status} onChange={set('status')} />

      <Box bg="bg" rounded="2xl" borderWidth="1px" borderColor="border.muted" shadow="xs" p="4">
        <Flex gap="3" wrap="wrap" align="center">
          <InputGroup flex="1" minW={{ base: 'full', md: '80' }} startElement={<SearchIcon />}>
            <Input
              rounded="full"
              type="search"
              placeholder={t('searchPlaceholder')}
              aria-label={tu('search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </InputGroup>
          <Button
            variant={moreOpen || extra > 0 ? 'solid' : 'outline'}
            rounded="full"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            aria-controls="order-more-filters"
          >
            <FilterIcon />
            {t('moreFilters')}
            {extra > 0 ? (
              <Badge rounded="full" bg="#ffc53d" color="gray.900">
                {extra}
              </Badge>
            ) : null}
          </Button>
          {filtered ? (
            <Button
              variant="ghost"
              rounded="full"
              onClick={() => {
                setFilters(NO_FILTERS);
                setSearch('');
              }}
            >
              {t('clearFilters')}
            </Button>
          ) : null}
        </Flex>
        <Collapsible.Root open={moreOpen}>
          <Collapsible.Content id="order-more-filters">
            <Flex
              gap="3"
              wrap="wrap"
              align="end"
              pt="4"
              mt="4"
              borderTopWidth="1px"
              borderColor="border.muted"
            >
              <Labeled label={t('payment')}>
                <FilterSelect
                  label={t('payment')}
                  allLabel={t('all')}
                  value={filters.paymentStatus}
                  onChange={set('paymentStatus')}
                  options={PAYMENT_STATUSES.map((s) => ({ value: s, label: tp(s) }))}
                />
              </Labeled>
              <Labeled label={t('paymentMethod')}>
                <FilterSelect
                  label={t('paymentMethod')}
                  allLabel={t('all')}
                  value={filters.paymentMethod}
                  onChange={set('paymentMethod')}
                  options={(['ONLINE', 'PAY_ON_DELIVERY'] as const).map((m) => ({
                    value: m,
                    label: tm(m),
                  }))}
                />
              </Labeled>
              <Labeled label={t('deliveryMethod')}>
                <FilterSelect
                  label={t('deliveryMethod')}
                  allLabel={t('all')}
                  value={filters.deliveryMethod}
                  onChange={set('deliveryMethod')}
                  options={(['DELIVERY', 'PICKUP'] as const).map((m) => ({
                    value: m,
                    label: t(`method.${m}`),
                  }))}
                />
              </Labeled>
              <Labeled label={t('channel')}>
                <FilterSelect
                  label={t('channel')}
                  allLabel={t('all')}
                  value={filters.channel}
                  onChange={set('channel')}
                  options={(['WEB', 'TIKTOK_LIVE'] as const).map((c) => ({
                    value: c,
                    label: tc(c),
                  }))}
                />
              </Labeled>
              <DateFilter label={t('from')} value={filters.from} onChange={set('from')} />
              <DateFilter label={t('to')} value={filters.to} onChange={set('to')} />
            </Flex>
          </Collapsible.Content>
        </Collapsible.Root>
      </Box>

      <PagedList
        connection={list}
        error={error}
        onRetry={() => void refetch()}
        empty={filtered ? t('noMatch') : t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(nodes) => <OrdersTable orders={nodes} />}
      </PagedList>
    </Stack>
  );
}

/** Pills for each status; the work counts come from the dashboard summary. */
function StatusTabs({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTranslations('orders');
  const ts = useTranslations('enums.orderStatus');
  const can = useCan();
  const { data } = useQuery(DashboardSummaryDocument, {
    variables: { orders: can('orders.view'), manager: false, custom: false },
    pollInterval: 60_000,
    fetchPolicy: 'cache-and-network',
  });
  const o = data?.dashboardSummary.orders;
  const counts: Partial<Record<OrderStatus, number>> = o
    ? {
        PENDING: o.pending,
        CONFIRMED: o.toPack,
        PACKED: o.packed,
        SHIPPED: o.shipped,
        READY_FOR_PICKUP: o.readyForPickup,
        DELIVERY_FAILED: o.deliveryFailed,
      }
    : {};
  const tabs: { key: string; label: string; count?: number; palette?: string }[] = [
    { key: '', label: t('all') },
    ...STATUS_TABS.map((s) => ({
      key: s,
      label: ts(s),
      count: counts[s],
      palette: ORDER_STATUS_PALETTE[s],
    })),
  ];
  return (
    <Box
      role="group"
      aria-label={t('status')}
      overflowX="auto"
      mx={{ base: '-4', md: '0' }}
      px={{ base: '4', md: '0' }}
      css={{ scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}
    >
      <HStack gap="2" w="max-content">
        {tabs.map((tab) => {
          const on = value === tab.key;
          return (
            <Button
              key={tab.key || 'all'}
              size="sm"
              rounded="full"
              variant={on ? 'solid' : 'outline'}
              bg={on ? 'gray.900' : 'bg'}
              color={on ? 'white' : 'fg'}
              borderColor={on ? 'gray.900' : 'border'}
              _hover={on ? undefined : { borderColor: 'fg' }}
              aria-pressed={on}
              onClick={() => onChange(tab.key)}
            >
              {tab.palette ? (
                <Box boxSize="2" rounded="full" bg={`${tab.palette}.solid`} aria-hidden="true" />
              ) : null}
              {tab.label}
              {tab.count ? (
                <Box
                  as="span"
                  px="1.5"
                  minW="5"
                  rounded="full"
                  fontSize="xs"
                  fontWeight="bold"
                  bg={on ? '#ffc53d' : 'bg.muted'}
                  color={on ? 'gray.900' : 'fg'}
                >
                  {formatCount(tab.count)}
                </Box>
              ) : null}
            </Button>
          );
        })}
      </HStack>
    </Box>
  );
}

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack gap="1">
      <Text fontSize="xs" fontWeight="semibold" color="fg.muted" aria-hidden="true">
        {label}
      </Text>
      {children}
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
      <Field.Label fontSize="xs" color="fg.muted" fontWeight="semibold">
        {label}
      </Field.Label>
      <Input size="sm" type="date" value={value} onChange={(e) => onChange(e.target.value)} />
    </Field.Root>
  );
}

const Svg = ({ d }: { d: string }) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d={d} />
  </svg>
);
const SearchIcon = () => <Svg d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4" />;
const FilterIcon = () => <Svg d="M4 6h16M7 12h10M10 18h4" />;
const RefreshIcon = () => <Svg d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />;
