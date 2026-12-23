'use client';

import { useQuery } from '@apollo/client/react';
import {
  Badge,
  Code,
  Collapsible,
  Field,
  HStack,
  Input,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { FilterSelect } from '@/components/form/fields';
import { AuditLogDocument, type AuditLogQuery } from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { knownText } from '@/lib/known-text';
import { shopDayEnd, shopDayStart } from '@/lib/shop-dates';
import { auditChanges } from './audit-changes';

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

/** Every recorded change, newest first (OWNER and MANAGER). Entries are never edited or deleted. */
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
  const list = data?.auditLog;
  return (
    <Stack gap="4">
      <PageHeader title={t('title')} intro={t('intro')} />
      <HStack gap="3" wrap="wrap" align="end">
        <FilterSelect
          label={t('action')}
          allLabel={t('allActions')}
          value={action}
          onChange={setAction}
          options={AUDIT_ACTIONS.map((a) => ({ value: a, label: actionName(a) }))}
        />
        <Field.Root w="auto">
          <Field.Label fontSize="xs">{t('from')}</Field.Label>
          <Input size="sm" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field.Root>
        <Field.Root w="auto">
          <Field.Label fontSize="xs">{t('to')}</Field.Label>
          <Input size="sm" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field.Root>
      </HStack>
      <PagedList
        connection={list}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(nodes) => (
          <>
            <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
              <Table.Root size="sm">
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeader>{t('at')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('who')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('action')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('changes')}</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {nodes.map((node) => (
                    <AuditRow key={node.id} entry={node} />
                  ))}
                </Table.Body>
              </Table.Root>
            </Table.ScrollArea>
          </>
        )}
      </PagedList>
    </Stack>
  );
}

function useAuditAction(): (action: string) => string {
  const t = useTranslations('audit.actions');
  return useCallback((action) => knownText(t, action), [t]);
}

function AuditRow({ entry }: { entry: Entry }) {
  const t = useTranslations('audit');
  const tr = useTranslations('admin.roles');
  const actionName = useAuditAction();
  const dateTime = useDateTime();
  const changes = auditChanges(entry.before, entry.after);
  const created = !entry.before;
  return (
    <Table.Row verticalAlign="top">
      <Table.Cell whiteSpace="nowrap">{dateTime(entry.at)}</Table.Cell>
      <Table.Cell>
        <Text>{entry.actor?.name ?? t('system')}</Text>
        {entry.actorRole ? (
          <Text fontSize="xs" color="fg.muted">
            {tr(entry.actorRole)}
          </Text>
        ) : null}
      </Table.Cell>
      <Table.Cell>
        <Badge>{actionName(entry.action)}</Badge>
        <Text fontSize="xs" color="fg.muted">
          {entry.entityType} · {entry.entityId}
        </Text>
      </Table.Cell>
      <Table.Cell>
        <Collapsible.Root defaultOpen={changes.length <= 3}>
          <Collapsible.Trigger asChild>
            <Text as="button" fontSize="xs" color="fg.muted" textDecoration="underline">
              {t('fieldCount', { count: changes.length })}
            </Text>
          </Collapsible.Trigger>
          <Collapsible.Content>
            <Stack gap="1" mt="1">
              {changes.map((c) => (
                <Text key={c.field} fontSize="xs">
                  <Code fontSize="xs">{c.field}</Code>{' '}
                  {created ? c.after : `${c.before} → ${c.after}`}
                </Text>
              ))}
            </Stack>
          </Collapsible.Content>
        </Collapsible.Root>
      </Table.Cell>
    </Table.Row>
  );
}
