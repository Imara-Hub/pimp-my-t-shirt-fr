'use client';

import { useQuery } from '@apollo/client/react';
import { initials } from '@/lib/initials';
import {
  Badge,
  Box,
  Button,
  Field,
  Grid,
  Heading,
  HStack,
  Input,
  Link,
  Stack,
  Text,
  type TextProps,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useFormatter, useTranslations } from 'next-intl';
import { Fragment, useCallback, useState } from 'react';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { FilterSelect } from '@/components/form/fields';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { NAV_ICONS } from '@/features/admin-shell/NavIcons';
import { AuditLogDocument, type AuditLogQuery } from '@/graphql/generated/graphql';
import { knownText } from '@/lib/known-text';
import { shopDayEnd, shopDayStart, shopToday } from '@/lib/shop-dates';
import { auditArea, auditChanges } from './audit-changes';

type Entry = AuditLogQuery['auditLog']['edges'][number]['node'];

/** The audit actions the API writes (the filter); an action not listed here still shows. */
export const AUDIT_ACTIONS = [
  'settings.update',
  'staff.create',
  'staff.role_change',
  'staff.disable',
  'staff.enable',
  'staff.password_reset',
  'staff.password_change',
  'delivery_zone.create',
  'delivery_zone.update',
  'category.create',
  'category.update',
  'product.create',
  'product.update',
  'product.status_change',
  'product.colour_add',
  'product.colour_update',
  'product.photos_set',
  'variant.create',
  'variant.update',
  'stock.receive',
  'stock.adjust',
  'stock.write_off',
  'order.courier',
  'order.payment_collected',
  'order.cancel',
  'order.refund',
  'payment.refund',
  'live.create',
  'live.update',
  'live.status',
  'discount.create',
  'discount.update',
  'custom_order.quote',
  'custom_order.reject',
  'custom_order.cancel',
] as const;

/** Longer values (photo lists, JSON) are cut here; the whole value is in the tooltip. */
const LONG_VALUE = 120;

function Value({ text, ...props }: { text: string } & TextProps) {
  const long = text.length > LONG_VALUE;
  return (
    <Text wordBreak="break-word" title={long ? text : undefined} {...props}>
      {long ? `${text.slice(0, LONG_VALUE)}…` : text}
    </Text>
  );
}

/** How many changed fields show before "show all". */
const SHOWN_FIELDS = 4;

/**
 * Every recorded change, newest first, grouped by shop day (OWNER and MANAGER). Entries are never
 * edited or deleted.
 */
export function AuditPage() {
  const t = useTranslations('audit');
  const actionName = useAuditAction();
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { data, error, refetch, fetchMore } = useQuery(AuditLogDocument, {
    variables: {
      first: 30,
      action: action || undefined,
      from: from ? shopDayStart(from) : undefined,
      to: to ? shopDayEnd(to) : undefined,
    },
  });
  const filtered = Boolean(action || from || to);
  return (
    <Stack gap="5">
      <PageHeader title={t('title')} intro={t('intro')} />
      <HStack
        gap="3"
        wrap="wrap"
        align="end"
        p="4"
        bg="bg"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.muted"
        shadow="xs"
      >
        <FilterSelect
          label={t('action')}
          allLabel={t('allActions')}
          value={action}
          onChange={setAction}
          options={AUDIT_ACTIONS.map((a) => ({ value: a, label: actionName(a) }))}
        />
        <Field.Root w="auto">
          <Field.Label fontSize="xs">{t('from')}</Field.Label>
          <Input
            size="sm"
            type="date"
            rounded="lg"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field.Root>
        <Field.Root w="auto">
          <Field.Label fontSize="xs">{t('to')}</Field.Label>
          <Input
            size="sm"
            type="date"
            rounded="lg"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field.Root>
        {filtered ? (
          <Button
            size="sm"
            variant="ghost"
            rounded="full"
            onClick={() => {
              setAction('');
              setFrom('');
              setTo('');
            }}
          >
            {t('clear')}
          </Button>
        ) : null}
      </HStack>
      <PagedList
        connection={data?.auditLog}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(nodes) => <Timeline entries={nodes} />}
      </PagedList>
    </Stack>
  );
}

function useAuditAction(): (action: string) => string {
  const t = useTranslations('audit.actions');
  return useCallback((action) => knownText(t, action), [t]);
}

/** The entries under a heading for each shop day (today says so). */
function Timeline({ entries }: { entries: Entry[] }) {
  const t = useTranslations('audit');
  const format = useFormatter();
  const today = shopToday();
  const days: { day: string; entries: Entry[] }[] = [];
  for (const entry of entries) {
    const day = shopToday(new Date(entry.at));
    const last = days.at(-1);
    if (last?.day === day) last.entries.push(entry);
    else days.push({ day, entries: [entry] });
  }
  return (
    <Stack gap="6">
      {days.map(({ day, entries: list }) => (
        <Stack as="section" key={day} gap="3" aria-label={day}>
          <HStack gap="3">
            <Heading as="h2" fontSize="sm" fontWeight="bold" whiteSpace="nowrap">
              {day === today
                ? t('today')
                : format.dateTime(new Date(list[0]!.at), {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
            </Heading>
            <Box flex="1" h="1px" bg="border.muted" />
            <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">
              {t('entryCount', { count: list.length })}
            </Text>
          </HStack>
          <Stack
            gap="2.5"
            ps={{ md: '4' }}
            borderStartWidth={{ md: '2px' }}
            borderColor="border.muted"
          >
            {list.map((entry) => (
              <AuditCard key={entry.id} entry={entry} />
            ))}
          </Stack>
        </Stack>
      ))}
    </Stack>
  );
}

function AuditCard({ entry }: { entry: Entry }) {
  const t = useTranslations('audit');
  const tr = useTranslations('admin.roles');
  const actionName = useAuditAction();
  const format = useFormatter();
  const href = useAdminHref();
  const [all, setAll] = useState(false);
  const area = auditArea(entry.action, entry.entityId);
  const changes = auditChanges(entry.before, entry.after);
  const created = !entry.before;
  const shown = all ? changes : changes.slice(0, SHOWN_FIELDS);
  const name = actionName(entry.action);
  const who = entry.actor?.name ?? t('system');

  return (
    <Box
      as="article"
      aria-label={name}
      p={{ base: '4', md: '5' }}
      bg="bg"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      shadow="xs"
    >
      <HStack gap="3" align="start">
        <Box
          display="grid"
          placeItems="center"
          boxSize="10"
          flexShrink={0}
          rounded="xl"
          colorPalette={area.palette}
          bg="colorPalette.subtle"
          color="colorPalette.fg"
          aria-hidden="true"
        >
          {NAV_ICONS[area.screen]}
        </Box>
        <Stack gap="1" flex="1" minW="0">
          <HStack justify="space-between" gap="3" align="start" wrap="wrap">
            <Text fontWeight="bold">{name}</Text>
            <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">
              {format.dateTime(new Date(entry.at), { timeStyle: 'short' })}
            </Text>
          </HStack>
          <HStack gap="2" fontSize="sm" wrap="wrap">
            <Box
              display="grid"
              placeItems="center"
              boxSize="6"
              rounded="full"
              bg="gray.900"
              color="white"
              fontSize="2xs"
              fontWeight="bold"
              aria-hidden="true"
            >
              {initials(who)}
            </Box>
            <Text fontWeight="medium">{who}</Text>
            {entry.actorRole ? (
              <Badge size="sm" rounded="full" variant="surface">
                {tr(entry.actorRole)}
              </Badge>
            ) : null}
            {area.path ? (
              <Link asChild fontSize="sm" fontWeight="semibold" color="fg" ms="auto">
                <NextLink href={href(area.path)}>{t('open')} →</NextLink>
              </Link>
            ) : null}
          </HStack>
        </Stack>
      </HStack>

      {changes.length > 0 ? (
        <Box mt="4" rounded="xl" bg="bg.subtle" p="3" overflowX="auto">
          <Grid
            templateColumns={created ? 'minmax(8rem, auto) 1fr' : 'minmax(8rem, auto) 1fr 1fr'}
            columnGap="4"
            rowGap="2"
            fontSize="xs"
            minW={created ? undefined : '28rem'}
          >
            <Text color="fg.muted" fontWeight="semibold">
              {t('field')}
            </Text>
            {created ? null : (
              <Text color="fg.muted" fontWeight="semibold">
                {t('before')}
              </Text>
            )}
            <Text color="fg.muted" fontWeight="semibold">
              {created ? t('value') : t('after')}
            </Text>
            {shown.map((c) => (
              <Fragment key={c.field}>
                <Text fontFamily="mono" color="fg.muted" wordBreak="break-word">
                  {c.field}
                </Text>
                {created ? null : (
                  <Value text={c.before} color="red.700" textDecoration="line-through" />
                )}
                <Value text={c.after} color="green.700" fontWeight="medium" />
              </Fragment>
            ))}
          </Grid>
          {changes.length > SHOWN_FIELDS ? (
            <Button
              size="xs"
              variant="plain"
              textDecoration="underline"
              mt="2"
              px="0"
              onClick={() => setAll((a) => !a)}
            >
              {all ? t('showLess') : t('showAll', { count: changes.length })}
            </Button>
          ) : null}
        </Box>
      ) : null}
      <Text fontSize="2xs" color="fg.subtle" fontFamily="mono" mt="3" title={entry.entityId}>
        {entry.entityType} · {entry.entityId}
      </Text>
    </Box>
  );
}
