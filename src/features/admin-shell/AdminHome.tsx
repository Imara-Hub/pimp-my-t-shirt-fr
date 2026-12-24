'use client';

import { useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  Heading,
  HStack,
  LinkBox,
  LinkOverlay,
  SimpleGrid,
  Stack,
  Stat,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Money } from '@/components/admin/Money';
import { QueryState } from '@/components/admin/QueryState';
import { useSession } from '@/features/admin-auth/SessionProvider';
import { DashboardSummaryDocument } from '@/graphql/generated/graphql';
import { formatCount } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { useAdminHref } from './AdminBase';
import { useCan } from './use-staff';

/** The dashboard home: what needs doing now, for the parts this role may see. */
export function AdminHome() {
  const state = useSession();
  const t = useTranslations('admin');
  if (state.status !== 'signedIn') return null;
  return (
    <Stack gap="6">
      <Stack gap="1">
        <Heading as="h1" size="xl">
          {t('home.welcome', { name: state.staff.name })}
        </Heading>
        <Text color="fg.muted">{t('home.intro', { role: t(`roles.${state.staff.role}`) })}</Text>
      </Stack>
      <Summary />
    </Stack>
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
  if (!s) return <QueryState error={error} onRetry={() => void refetch()} />;
  return (
    <Stack gap="6">
      {s.today ? (
        <Group title={t('today')}>
          <SimpleGrid columns={{ base: 2, md: 4 }} gap="3">
            <Figure label={t('todaySales')} value={<Money amount={s.today.sales} />} />
            <Figure label={t('todayReceived')} value={<Money amount={s.today.netReceived} />} />
            <Figure label={t('todayUnpaid')} value={<Money amount={s.today.unpaid} />} />
            <Figure label={t('todayOrders')} value={formatCount(s.today.orders)} />
          </SimpleGrid>
        </Group>
      ) : null}
      {s.liveNow ? (
        <LinkBox borderWidth="1px" rounded="md" p="4" bg="bg" borderColor="red.emphasized">
          <HStack justify="space-between" wrap="wrap" gap="3">
            <HStack gap="3">
              <Badge colorPalette="red">{t('liveBadge')}</Badge>
              <LinkOverlay asChild fontWeight="semibold">
                <NextLink href={href(`/live/${s.liveNow.id}`)}>{text(s.liveNow.title)}</NextLink>
              </LinkOverlay>
            </HStack>
            <Text fontSize="sm" color="fg.muted">
              {t('liveResults', {
                orders: s.liveNow.results.orders,
                units: s.liveNow.results.units,
              })}{' '}
              · <Money amount={s.liveNow.results.revenue} />
            </Text>
          </HStack>
        </LinkBox>
      ) : null}
      <Group title={t('toDo')}>
        <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} gap="3">
          {s.orders ? (
            <>
              <Count
                label={t('toPack')}
                n={s.orders.toPack}
                to={href('/orders?status=CONFIRMED')}
              />
              <Count label={t('packed')} n={s.orders.packed} to={href('/orders?status=PACKED')} />
              <Count
                label={t('readyForPickup')}
                n={s.orders.readyForPickup}
                to={href('/orders?status=READY_FOR_PICKUP')}
              />
              <Count
                label={t('deliveryFailed')}
                n={s.orders.deliveryFailed}
                to={href('/orders?status=DELIVERY_FAILED')}
                warn
              />
              <Count
                label={t('pending')}
                n={s.orders.pending}
                to={href('/orders?status=PENDING')}
              />
            </>
          ) : null}
          {s.refundDue !== undefined && s.refundDue !== null ? (
            <Count label={t('refundDue')} n={s.refundDue} to={href('/refunds')} warn />
          ) : null}
          {s.customOrders ? (
            <>
              <Count
                label={t('toQuote')}
                n={s.customOrders.toQuote}
                to={href('/custom-orders?status=SUBMITTED')}
              />
              <Count
                label={t('toPrint')}
                n={s.customOrders.toPrint}
                to={href('/custom-orders?status=APPROVED')}
              />
              <Count
                label={t('printing')}
                n={s.customOrders.printing}
                to={href('/custom-orders?status=IN_PRINTING')}
              />
            </>
          ) : null}
          <Count
            label={t('lowStock')}
            n={s.lowStock}
            to={can('stock.manage') ? href('/stock') : undefined}
            warn
          />
        </SimpleGrid>
      </Group>
      {can('catalogue.edit') ? (
        <Group title={t('shortcuts')}>
          <HStack gap="2" wrap="wrap">
            <Button asChild size="sm" variant="outline">
              <NextLink href={href('/catalogue/new')}>{t('addProduct')}</NextLink>
            </Button>
            <Button asChild size="sm" variant="outline">
              <NextLink href={href('/categories')}>{t('categories')}</NextLink>
            </Button>
            {can('content.manage') ? (
              <Button asChild size="sm" variant="outline">
                <NextLink href={href('/storefront')}>{t('storefront')}</NextLink>
              </Button>
            ) : null}
            {can('live.manage') ? (
              <Button asChild size="sm" variant="outline">
                <NextLink href={href('/live/new')}>{t('newLive')}</NextLink>
              </Button>
            ) : null}
          </HStack>
        </Group>
      ) : null}
    </Stack>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box as="section" aria-label={title}>
      <Heading as="h2" size="md" mb="3">
        {title}
      </Heading>
      {children}
    </Box>
  );
}

function Figure({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Stat.Root borderWidth="1px" rounded="md" p="3" bg="bg">
      <Stat.Label>{label}</Stat.Label>
      <Stat.ValueText fontSize="lg">{value}</Stat.ValueText>
    </Stat.Root>
  );
}

/** One count; a link to the list when there is one. Non-zero warnings stand out. */
function Count({ label, n, to, warn }: { label: string; n: number; to?: string; warn?: boolean }) {
  const stressed = warn && n > 0;
  return (
    <LinkBox
      borderWidth="1px"
      rounded="md"
      p="3"
      bg="bg"
      borderColor={stressed ? 'orange.emphasized' : undefined}
      _hover={to ? { bg: 'bg.muted' } : undefined}
    >
      <Text fontSize="sm" color="fg.muted">
        {to ? (
          <LinkOverlay asChild>
            <NextLink href={to}>{label}</NextLink>
          </LinkOverlay>
        ) : (
          label
        )}
      </Text>
      <Text fontSize="2xl" fontWeight="semibold" color={stressed ? 'orange.fg' : undefined}>
        {formatCount(n)}
      </Text>
    </LinkBox>
  );
}
