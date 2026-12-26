'use client';

import { useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Heading,
  HStack,
  LinkBox,
  LinkOverlay,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, type ReactNode } from 'react';
import { Money } from '@/components/admin/Money';
import { QueryState } from '@/components/admin/QueryState';
import { useSession } from '@/features/admin-auth/SessionProvider';
import { OrderStatusBadge } from '@/features/admin-orders/StatusBadges';
import {
  DashboardSummaryDocument,
  ItemSalesReportDocument,
  OrdersDocument,
  SalesReportDocument,
} from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { addDays, shopToday } from '@/lib/shop-dates';
import { useAdminHref } from './AdminBase';
import { NAV_ICONS } from './NavIcons';
import { SalesChart, type DaySales } from './SalesChart';
import { useCan } from './use-staff';

const CHART_DAYS = 14;
const ACCENT = '#ffc53d';

/** The dashboard home: greeting, today's money, the last two weeks, and what needs doing. */
export function AdminHome() {
  const state = useSession();
  const can = useCan();
  if (state.status !== 'signedIn') return null;
  return (
    <Stack gap="6">
      <Welcome name={state.staff.name} role={state.staff.role} />
      <Summary />
      {can('reports.view') || can('orders.view') ? (
        <SimpleGrid columns={{ base: 1, xl: 3 }} gap="6">
          {can('reports.view') ? (
            <Box gridColumn={{ xl: 'span 2' }}>
              <SalesPanel />
            </Box>
          ) : null}
          {can('reports.view') ? <BestSellers /> : null}
          {can('orders.view') ? (
            <Box gridColumn={{ xl: can('reports.view') ? 'span 3' : 'span 3' }}>
              <RecentOrders />
            </Box>
          ) : null}
        </SimpleGrid>
      ) : null}
    </Stack>
  );
}

function greetingKey(now = new Date()): 'morning' | 'afternoon' | 'evening' {
  const hour = (now.getUTCHours() + 3) % 24; // shop time (UTC+3)
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

function Welcome({ name, role }: { name: string; role: string }) {
  const t = useTranslations('admin');
  const can = useCan();
  const href = useAdminHref();
  const locale = useLocale();
  const date = new Intl.DateTimeFormat(locale === 'sw' ? 'sw-TZ' : 'en-GB', {
    timeZone: 'Africa/Dar_es_Salaam',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  const actions: { key: string; label: string; to: string }[] = [
    can('catalogue.edit')
      ? { key: 'p', label: t('home.addProduct'), to: '/catalogue?new=1' }
      : null,
    can('live.manage') ? { key: 'l', label: t('home.newLive'), to: '/live?new=1' } : null,
    can('orders.view') ? { key: 'o', label: t('home.allOrders'), to: '/orders' } : null,
    can('content.manage') ? { key: 's', label: t('home.storefront'), to: '/storefront' } : null,
  ].filter((a) => a !== null);

  return (
    <Box
      position="relative"
      overflow="hidden"
      rounded="3xl"
      color="white"
      px={{ base: '6', md: '8' }}
      py={{ base: '6', md: '8' }}
      bg="#0d0d0d"
      backgroundImage={`radial-gradient(90% 120% at 100% 0%, rgb(255 197 61 / 0.28), transparent 55%), radial-gradient(60% 80% at 0% 100%, rgb(255 197 61 / 0.10), transparent 60%)`}
    >
      <Flex gap="6" direction={{ base: 'column', lg: 'row' }} align={{ lg: 'end' }}>
        <Stack gap="2" flex="1">
          <Text
            fontSize="xs"
            fontWeight="bold"
            letterSpacing="0.16em"
            textTransform="uppercase"
            color={ACCENT}
          >
            {date}
          </Text>
          <Heading
            as="h1"
            fontSize={{ base: '2xl', md: '4xl' }}
            fontWeight="black"
            letterSpacing="-0.02em"
          >
            {t(`home.greeting.${greetingKey()}`, { name: name.split(' ')[0] ?? name })}
          </Heading>
          <Text color="whiteAlpha.700" maxW="xl">
            {t('home.intro', { role: t(`roles.${role as 'OWNER'}`) })}
          </Text>
        </Stack>
        {actions.length > 0 ? (
          <HStack gap="2" wrap="wrap">
            {actions.map((a, i) => (
              <Button
                key={a.key}
                asChild
                size="sm"
                rounded="full"
                px="4"
                bg={i === 0 ? ACCENT : 'whiteAlpha.100'}
                color={i === 0 ? 'gray.900' : 'white'}
                borderWidth="1px"
                borderColor={i === 0 ? ACCENT : 'whiteAlpha.300'}
                _hover={{ bg: i === 0 ? '#ffd36b' : 'whiteAlpha.200' }}
              >
                <NextLink href={href(a.to)}>{a.label}</NextLink>
              </Button>
            ))}
          </HStack>
        ) : null}
      </Flex>
    </Box>
  );
}

function Summary() {
  const t = useTranslations('admin.home');
  const can = useCan();
  const href = useAdminHref();
  const text = useLocalized();
  const parts = {
    orders: can('orders.view'),
    manager: can('reports.view'),
    custom: can('customOrders.view'),
  };
  const { data, error, refetch } = useQuery(DashboardSummaryDocument, {
    variables: parts,
    // Counts move all day: fresh every minute while the home page is open.
    pollInterval: 60_000,
    fetchPolicy: 'cache-and-network',
  });
  const s = data?.dashboardSummary;
  if (!s) {
    if (error) return <QueryState error={error} onRetry={() => void refetch()} />;
    return (
      <SimpleGrid columns={{ base: 2, md: 4 }} gap="4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} h="28" rounded="2xl" />
        ))}
      </SimpleGrid>
    );
  }

  return (
    <Stack gap="6">
      {s.today ? (
        <SimpleGrid as="section" aria-label={t('today')} columns={{ base: 2, md: 4 }} gap="4">
          <Figure
            icon={NAV_ICONS.reports}
            label={t('todaySales')}
            value={<Money amount={s.today.sales} />}
            note={t('todayUnits', { n: s.today.units })}
            strong
          />
          <Figure
            icon={NAV_ICONS.refunds}
            label={t('todayReceived')}
            value={<Money amount={s.today.netReceived} />}
          />
          <Figure
            icon={NAV_ICONS.delivery}
            label={t('todayUnpaid')}
            value={<Money amount={s.today.unpaid} />}
            note={
              s.today.unpaidPayOnDelivery > 0 ? (
                <>
                  {t('todayPod')} <Money amount={s.today.unpaidPayOnDelivery} />
                </>
              ) : undefined
            }
          />
          <Figure
            icon={NAV_ICONS.orders}
            label={t('todayOrders')}
            value={formatCount(s.today.orders)}
          />
        </SimpleGrid>
      ) : null}

      {s.liveNow ? (
        <LinkBox
          rounded="2xl"
          p="5"
          bg="red.subtle"
          borderWidth="1px"
          borderColor="red.muted"
          _hover={{ borderColor: 'red.emphasized' }}
        >
          <HStack justify="space-between" wrap="wrap" gap="3">
            <HStack gap="3">
              <Badge colorPalette="red" variant="solid" rounded="full" px="2.5">
                <Box as="span" boxSize="1.5" rounded="full" bg="white" />
                {t('liveBadge')}
              </Badge>
              <LinkOverlay asChild fontWeight="bold">
                <NextLink href={href(`/live/${s.liveNow.id}`)}>{text(s.liveNow.title)}</NextLink>
              </LinkOverlay>
            </HStack>
            <Text fontSize="sm">
              {t('liveResults', {
                orders: s.liveNow.results.orders,
                units: s.liveNow.results.units,
              })}{' '}
              · <Money amount={s.liveNow.results.revenue} />
            </Text>
          </HStack>
        </LinkBox>
      ) : null}

      <Panel title={t('toDo')} subtitle={t('toDoText')}>
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3, xl: 4 }} gap="3">
          {s.orders ? (
            <>
              <Count
                icon={NAV_ICONS.orders}
                label={t('toPack')}
                n={s.orders.toPack}
                to={href('/orders?status=CONFIRMED')}
              />
              <Count
                icon={NAV_ICONS.delivery}
                label={t('packed')}
                n={s.orders.packed}
                to={href('/orders?status=PACKED')}
              />
              <Count
                icon={NAV_ICONS.storefront}
                label={t('readyForPickup')}
                n={s.orders.readyForPickup}
                to={href('/orders?status=READY_FOR_PICKUP')}
              />
              <Count
                icon={NAV_ICONS.delivery}
                label={t('deliveryFailed')}
                n={s.orders.deliveryFailed}
                to={href('/orders?status=DELIVERY_FAILED')}
                warn
              />
              <Count
                icon={NAV_ICONS.audit}
                label={t('pending')}
                n={s.orders.pending}
                to={href('/orders?status=PENDING')}
              />
            </>
          ) : null}
          {s.refundDue !== undefined && s.refundDue !== null ? (
            <Count
              icon={NAV_ICONS.refunds}
              label={t('refundDue')}
              n={s.refundDue}
              to={href('/refunds')}
              warn
            />
          ) : null}
          {s.customOrders ? (
            <>
              <Count
                icon={NAV_ICONS.customOrders}
                label={t('toQuote')}
                n={s.customOrders.toQuote}
                to={href('/custom-orders?status=SUBMITTED')}
              />
              <Count
                icon={NAV_ICONS.customOrders}
                label={t('toPrint')}
                n={s.customOrders.toPrint}
                to={href('/custom-orders?status=APPROVED')}
              />
              <Count
                icon={NAV_ICONS.customOrders}
                label={t('printing')}
                n={s.customOrders.printing}
                to={href('/custom-orders?status=IN_PRINTING')}
              />
            </>
          ) : null}
          <Count
            icon={NAV_ICONS.stock}
            label={t('lowStock')}
            n={s.lowStock}
            to={can('stock.manage') ? href('/stock') : undefined}
            warn
          />
        </SimpleGrid>
      </Panel>
    </Stack>
  );
}

function SalesPanel() {
  const t = useTranslations('admin.home');
  const href = useAdminHref();
  const today = shopToday();
  const from = addDays(today, -(CHART_DAYS - 1));
  const { data, error, refetch } = useQuery(SalesReportDocument, {
    variables: { period: { from, to: addDays(today, 1) }, groupBy: 'DAY' },
    pollInterval: 300_000,
    fetchPolicy: 'cache-and-network',
  });
  const report = data?.salesReport;
  // A day with no orders has no row: it shows as an empty bar (nothing summed here).
  const days = useMemo<DaySales[]>(() => {
    const byDay = new Map((report?.rows ?? []).map((r) => [r.key, r]));
    return Array.from({ length: CHART_DAYS }, (_, i) => {
      const day = addDays(from, i);
      const row = byDay.get(day);
      return { day, sales: row?.sales ?? 0, orders: row?.orders ?? 0 };
    });
  }, [report, from]);

  return (
    <Panel
      title={t('salesChart')}
      subtitle={t('salesChartText', { days: CHART_DAYS })}
      action={
        <Button asChild size="xs" variant="outline" rounded="full">
          <NextLink href={href('/reports')}>{t('openReports')}</NextLink>
        </Button>
      }
    >
      {report ? (
        <Stack gap="5">
          <HStack gap="8" wrap="wrap">
            <Stack gap="0">
              <Text fontSize="xs" color="fg.muted">
                {t('periodSales')}
              </Text>
              <Text fontSize="2xl" fontWeight="black" letterSpacing="-0.02em">
                <Money amount={report.totals.sales} />
              </Text>
            </Stack>
            <Stack gap="0">
              <Text fontSize="xs" color="fg.muted">
                {t('periodReceived')}
              </Text>
              <Text fontSize="lg" fontWeight="bold">
                <Money amount={report.totals.netReceived} />
              </Text>
            </Stack>
            <Stack gap="0">
              <Text fontSize="xs" color="fg.muted">
                {t('todayOrders')}
              </Text>
              <Text fontSize="lg" fontWeight="bold">
                {formatCount(report.totals.orders)}
              </Text>
            </Stack>
          </HStack>
          <SalesChart days={days} today={today} />
        </Stack>
      ) : error ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : (
        <Skeleton h="64" rounded="xl" />
      )}
    </Panel>
  );
}

function BestSellers() {
  const t = useTranslations('admin.home');
  const text = useLocalized();
  const href = useAdminHref();
  const today = shopToday();
  const { data, error, refetch } = useQuery(ItemSalesReportDocument, {
    variables: {
      period: { from: addDays(today, -29), to: addDays(today, 1) },
      groupBy: 'PRODUCT',
      first: 5,
    },
    pollInterval: 300_000,
    fetchPolicy: 'cache-and-network',
  });
  const rows = data?.itemSalesReport.rows;
  const top = rows?.[0]?.units ?? 1;

  return (
    <Panel title={t('bestSellers')} subtitle={t('bestSellersText')}>
      {rows ? (
        rows.length === 0 ? (
          <Text color="fg.muted" fontSize="sm">
            {t('noSales')}
          </Text>
        ) : (
          <Stack as="ol" gap="4" listStyleType="none" m="0" p="0">
            {rows.map((r, i) => (
              <Box as="li" key={r.key}>
                <HStack justify="space-between" gap="3" mb="1.5">
                  <HStack gap="3" minW="0">
                    <Box
                      display="grid"
                      placeItems="center"
                      boxSize="6"
                      flexShrink={0}
                      rounded="full"
                      fontSize="xs"
                      fontWeight="bold"
                      bg={i === 0 ? ACCENT : 'bg.muted'}
                      color={i === 0 ? 'gray.900' : 'fg.muted'}
                    >
                      {i + 1}
                    </Box>
                    {r.product ? (
                      <Text
                        asChild
                        fontSize="sm"
                        fontWeight="semibold"
                        truncate
                        _hover={{ textDecoration: 'underline' }}
                      >
                        <NextLink href={href(`/catalogue/${r.product.id}`)}>
                          {text(r.product.name)}
                        </NextLink>
                      </Text>
                    ) : (
                      <Text fontSize="sm" fontWeight="semibold" truncate>
                        {text(r.label)}
                      </Text>
                    )}
                  </HStack>
                  <Text fontSize="sm" color="fg.muted" flexShrink={0}>
                    {t('units', { n: r.units })}
                  </Text>
                </HStack>
                <Box h="1.5" rounded="full" bg="bg.muted" overflow="hidden" aria-hidden="true">
                  <Box
                    h="full"
                    rounded="full"
                    w={`${(r.units / top) * 100}%`}
                    bg={i === 0 ? '#f5b000' : 'gray.800'}
                    _dark={{ bg: i === 0 ? ACCENT : 'gray.300' }}
                  />
                </Box>
                <Text fontSize="xs" color="fg.muted" mt="1">
                  <Money amount={r.itemsRevenue} />
                </Text>
              </Box>
            ))}
          </Stack>
        )
      ) : error ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : (
        <Skeleton h="64" rounded="xl" />
      )}
    </Panel>
  );
}

function RecentOrders() {
  const t = useTranslations('admin.home');
  const href = useAdminHref();
  const when = useDateTime();
  const { data, error, refetch } = useQuery(OrdersDocument, {
    variables: { first: 6 },
    pollInterval: 60_000,
    fetchPolicy: 'cache-and-network',
  });
  const orders = data?.orders.edges.map((e) => e.node);

  return (
    <Panel
      title={t('recentOrders')}
      action={
        <Button asChild size="xs" variant="outline" rounded="full">
          <NextLink href={href('/orders')}>{t('allOrders')}</NextLink>
        </Button>
      }
    >
      {orders ? (
        orders.length === 0 ? (
          <Text color="fg.muted" fontSize="sm">
            {t('noOrders')}
          </Text>
        ) : (
          <Stack gap="0">
            {orders.map((o, i) => (
              <LinkBox
                key={o.id}
                display="grid"
                gridTemplateColumns={{ base: '1fr auto', md: '7rem 1fr 10rem auto' }}
                alignItems="center"
                gap={{ base: '1', md: '4' }}
                py="3"
                px="3"
                mx="-3"
                rounded="xl"
                borderTopWidth={i > 0 ? '1px' : '0'}
                borderColor="border.muted"
                _hover={{ bg: 'bg.muted' }}
              >
                <LinkOverlay asChild fontWeight="bold" fontSize="sm">
                  <NextLink href={href(`/orders/${o.id}`)}>{o.number}</NextLink>
                </LinkOverlay>
                <Stack gap="0" minW="0" order={{ base: 3, md: 0 }}>
                  <Text fontSize="sm" truncate>
                    {o.customer.name}
                  </Text>
                  <Text fontSize="xs" color="fg.muted">
                    {when(o.createdAt)}
                  </Text>
                </Stack>
                <Box order={{ base: 4, md: 0 }} justifySelf={{ base: 'end', md: 'start' }}>
                  <OrderStatusBadge status={o.status} />
                </Box>
                <Text
                  fontSize="sm"
                  fontWeight="semibold"
                  textAlign="end"
                  order={{ base: 2, md: 0 }}
                >
                  <Money amount={o.total} />
                </Text>
              </LinkBox>
            ))}
          </Stack>
        )
      ) : error ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : (
        <Skeleton h="48" rounded="xl" />
      )}
    </Panel>
  );
}

function Panel({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Box
      as="section"
      aria-label={title}
      bg="bg"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      shadow="xs"
      p={{ base: '5', md: '6' }}
      h="full"
    >
      <HStack justify="space-between" align="start" gap="3" mb="5">
        <Stack gap="0.5">
          <Heading as="h2" fontSize="lg" fontWeight="bold">
            {title}
          </Heading>
          {subtitle ? (
            <Text fontSize="sm" color="fg.muted">
              {subtitle}
            </Text>
          ) : null}
        </Stack>
        {action}
      </HStack>
      {children}
    </Box>
  );
}

function Figure({
  icon,
  label,
  value,
  note,
  strong,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  note?: ReactNode;
  strong?: boolean;
}) {
  return (
    <Stack
      gap="3"
      rounded="2xl"
      p="5"
      borderWidth="1px"
      borderColor={strong ? 'transparent' : 'border.muted'}
      bg={strong ? ACCENT : 'bg'}
      color={strong ? 'gray.900' : undefined}
      shadow="xs"
    >
      <HStack justify="space-between">
        <Text fontSize="sm" fontWeight="medium" color={strong ? 'gray.800' : 'fg.muted'}>
          {label}
        </Text>
        <Box
          display="grid"
          placeItems="center"
          boxSize="8"
          rounded="full"
          bg={strong ? 'blackAlpha.100' : 'bg.muted'}
          aria-hidden="true"
        >
          {icon}
        </Box>
      </HStack>
      <Text
        fontSize={{ base: 'xl', md: '2xl' }}
        fontWeight="black"
        letterSpacing="-0.02em"
        lineHeight="1.1"
      >
        {value}
      </Text>
      {note ? (
        <Text fontSize="xs" color={strong ? 'gray.800' : 'fg.muted'}>
          {note}
        </Text>
      ) : null}
    </Stack>
  );
}

/** One count; a link to the list when there is one. Non-zero warnings stand out. */
function Count({
  icon,
  label,
  n,
  to,
  warn,
}: {
  icon: ReactNode;
  label: string;
  n: number;
  to?: string;
  warn?: boolean;
}) {
  const stressed = warn && n > 0;
  const busy = !warn && n > 0;
  return (
    <LinkBox
      display="flex"
      alignItems="center"
      gap="3"
      rounded="xl"
      p="3"
      borderWidth="1px"
      borderColor={stressed ? 'orange.muted' : 'border.muted'}
      bg={stressed ? 'orange.subtle' : 'bg'}
      transition="border-color 0.15s, transform 0.15s"
      _hover={
        to
          ? { borderColor: stressed ? 'orange.emphasized' : 'fg', transform: 'translateY(-1px)' }
          : undefined
      }
    >
      <Box
        display="grid"
        placeItems="center"
        boxSize="10"
        flexShrink={0}
        rounded="lg"
        bg={stressed ? 'orange.muted' : busy ? 'gray.900' : 'bg.muted'}
        color={stressed ? 'orange.fg' : busy ? ACCENT : 'fg.muted'}
        aria-hidden="true"
      >
        {icon}
      </Box>
      <Text fontSize="sm" color={stressed ? 'orange.fg' : 'fg.muted'} flex="1" lineHeight="1.3">
        {to ? (
          <LinkOverlay asChild>
            <NextLink href={to}>{label}</NextLink>
          </LinkOverlay>
        ) : (
          label
        )}
      </Text>
      <Text
        fontSize="xl"
        fontWeight="bold"
        minW="6"
        textAlign="end"
        color={stressed ? 'orange.fg' : n === 0 ? 'fg.subtle' : 'fg'}
      >
        {formatCount(n)}
      </Text>
    </LinkBox>
  );
}
