'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Box, Button, Flex, HStack, Stack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormAlert } from '@/components/FormAlert';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { PillFilter } from '@/components/admin/PillFilter';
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
  const [status, setStatus] = useState<NotificationStatus | ''>('');
  const { data, error, refetch, fetchMore } = useQuery(NotificationOutboxDocument, {
    variables: { first: 30, status: status || undefined },
  });
  const list = data?.notificationOutbox;
  return (
    <Stack gap="5">
      <PageHeader title={t('title')} intro={t('intro')} />
      <PillFilter
        label={t('status')}
        value={status}
        onChange={setStatus}
        options={[
          { value: '' as const, label: t('allStatuses') },
          ...STATUSES.map((s) => ({ value: s, label: tn(s) })),
        ]}
      />
      <PagedList
        connection={list}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(nodes) => (
          <Stack gap="3">
            {nodes.map((node) => (
              <OutboxCard key={node.id} message={node} />
            ))}
          </Stack>
        )}
      </PagedList>
    </Stack>
  );
}

function ChannelIcon({ email }: { email: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {email ? (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </>
      ) : (
        <path d="M4 5h16v11H9l-5 4z" />
      )}
    </svg>
  );
}

function OutboxCard({ message }: { message: NotificationFieldsFragment }) {
  const t = useTranslations('outbox');
  const tn = useTranslations('enums.notificationStatus');
  const templateName = useNotificationTemplate();
  const dateTime = useDateTime();
  const [retry] = useMutation(RetryNotificationDocument);
  const action = useApiAction();
  const email = message.channel === 'EMAIL';
  const palette = NOTIFICATION_PALETTE[message.status];
  return (
    <HStack
      as="article"
      aria-label={templateName(message.template)}
      align="start"
      gap="4"
      p="4"
      rounded="2xl"
      borderWidth="1px"
      borderColor={message.status === 'FAILED' ? 'red.muted' : 'border.muted'}
      bg="bg"
      shadow="xs"
    >
      <Box
        display="grid"
        placeItems="center"
        boxSize="10"
        flexShrink={0}
        rounded="full"
        bg={`${palette}.subtle`}
        color={`${palette}.fg`}
      >
        <ChannelIcon email={email} />
      </Box>
      <Stack gap="2" flex="1" minW="0">
        <Flex gap="2" align="center" wrap="wrap">
          <Text fontWeight="bold">{templateName(message.template)}</Text>
          <Badge colorPalette={palette} variant="subtle" rounded="full" px="2.5">
            {tn(message.status)}
          </Badge>
          <Text fontSize="xs" color="fg.muted" ms={{ md: 'auto' }} whiteSpace="nowrap">
            {dateTime(message.sentAt ?? message.createdAt)}
          </Text>
        </Flex>
        <Text fontSize="xs" color="fg.muted">
          {t(email ? 'byEmail' : 'bySms')} ·{' '}
          <Text as="span" fontFamily="mono">
            {message.to}
          </Text>
        </Text>
        <Box px="3.5" py="2.5" rounded="xl" roundedTopLeft="sm" bg="bg.subtle">
          {message.subject ? (
            <Text fontSize="sm" fontWeight="semibold" mb="1">
              {message.subject}
            </Text>
          ) : null}
          <Text fontSize="sm" whiteSpace="pre-wrap" lineClamp={4}>
            {message.text}
          </Text>
        </Box>
        <Flex gap="3" align="center" wrap="wrap">
          <Text fontSize="xs" color="fg.muted">
            {t('attempts', { count: message.attempts })}
          </Text>
          {message.lastError ? (
            <Text fontSize="xs" color="red.fg" px="2" py="0.5" rounded="md" bg="red.subtle">
              {message.lastError}
            </Text>
          ) : null}
          {message.status === 'FAILED' ? (
            <Button
              size="xs"
              rounded="full"
              ms="auto"
              bg="gray.900"
              color="white"
              loading={action.pending}
              onClick={() =>
                void action.run(() => retry({ variables: { id: message.id } }), t('retried'))
              }
            >
              {t('retry')}
            </Button>
          ) : null}
        </Flex>
        {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
      </Stack>
    </HStack>
  );
}
