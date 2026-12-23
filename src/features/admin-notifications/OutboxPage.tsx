'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button, Stack, Table, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormAlert } from '@/components/FormAlert';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { FilterSelect } from '@/components/form/fields';
import {
  NotificationOutboxDocument,
  RetryNotificationDocument,
  type NotificationFieldsFragment,
  type NotificationStatus,
} from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { useApiAction } from '@/lib/form/use-api-form';
import { useNotificationTemplate } from '@/lib/notification-template';

const STATUSES: readonly NotificationStatus[] = ['PENDING', 'SENT', 'FAILED'];

export const NOTIFICATION_PALETTE: Record<NotificationStatus, string> = {
  PENDING: 'yellow',
  SENT: 'green',
  FAILED: 'red',
};

/** Every SMS and email, newest first. A failed one can be tried again. */
export function OutboxPage() {
  const t = useTranslations('outbox');
  const tn = useTranslations('enums.notificationStatus');
  const [status, setStatus] = useState('');
  const { data, error, refetch, fetchMore } = useQuery(NotificationOutboxDocument, {
    variables: { first: 30, status: (status || undefined) as NotificationStatus | undefined },
  });
  const list = data?.notificationOutbox;
  return (
    <Stack gap="4">
      <PageHeader title={t('title')} intro={t('intro')} />
      <FilterSelect
        label={t('status')}
        allLabel={t('allStatuses')}
        value={status}
        onChange={setStatus}
        options={STATUSES.map((s) => ({ value: s, label: tn(s) }))}
      />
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
                    <Table.ColumnHeader>{t('message')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('to')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('at')}</Table.ColumnHeader>
                    <Table.ColumnHeader />
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {nodes.map((node) => (
                    <OutboxRow key={node.id} message={node} />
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

function OutboxRow({ message }: { message: NotificationFieldsFragment }) {
  const t = useTranslations('outbox');
  const tn = useTranslations('enums.notificationStatus');
  const templateName = useNotificationTemplate();
  const dateTime = useDateTime();
  const [retry] = useMutation(RetryNotificationDocument);
  const action = useApiAction();
  return (
    <Table.Row verticalAlign="top">
      <Table.Cell maxW="md">
        <Text fontWeight="medium">{templateName(message.template)}</Text>
        {message.subject ? <Text fontSize="sm">{message.subject}</Text> : null}
        <Text fontSize="xs" color="fg.muted" whiteSpace="pre-wrap" lineClamp={3}>
          {message.text}
        </Text>
      </Table.Cell>
      <Table.Cell>
        <Text>{message.channel}</Text>
        <Text fontSize="xs" color="fg.muted">
          {message.to}
        </Text>
      </Table.Cell>
      <Table.Cell>
        <Badge colorPalette={NOTIFICATION_PALETTE[message.status]}>{tn(message.status)}</Badge>
        <Text fontSize="xs" color="fg.muted">
          {t('attempts', { count: message.attempts })}
        </Text>
        {message.lastError ? (
          <Text fontSize="xs" color="red.fg">
            {message.lastError}
          </Text>
        ) : null}
      </Table.Cell>
      <Table.Cell whiteSpace="nowrap">{dateTime(message.sentAt ?? message.createdAt)}</Table.Cell>
      <Table.Cell textAlign="end">
        {message.status === 'FAILED' ? (
          <Stack gap="1" align="end">
            <Button
              size="xs"
              variant="outline"
              loading={action.pending}
              onClick={() =>
                void action.run(() => retry({ variables: { id: message.id } }), t('retried'))
              }
            >
              {t('retry')}
            </Button>
            {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
          </Stack>
        ) : null}
      </Table.Cell>
    </Table.Row>
  );
}
