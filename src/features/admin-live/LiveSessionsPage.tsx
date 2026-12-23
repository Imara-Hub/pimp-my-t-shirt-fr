'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Button, HStack, Link, Stack, Table, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Money } from '@/components/admin/Money';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { FilterSelect } from '@/components/form/fields';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { LiveSessionsDocument, type LiveSessionStatus } from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { LIVE_PALETTE, LIVE_STATUSES } from './live-rules';

/** TikTok live sessions, newest first (MANAGER). */
export function LiveSessionsPage() {
  const t = useTranslations('live');
  const ts = useTranslations('enums.liveStatus');
  const href = useAdminHref();
  const text = useLocalized();
  const dateTime = useDateTime();
  const [status, setStatus] = useState('');
  const { data, error, refetch, fetchMore } = useQuery(LiveSessionsDocument, {
    variables: { first: 20, status: (status || undefined) as LiveSessionStatus | undefined },
  });
  return (
    <Stack gap="4">
      <PageHeader
        title={t('title')}
        intro={t('intro')}
        actions={
          <Button asChild size="sm">
            <NextLink href={href('/live/new')}>{t('add')}</NextLink>
          </Button>
        }
      />
      <FilterSelect
        label={t('status')}
        allLabel={t('allStatuses')}
        value={status}
        onChange={setStatus}
        options={LIVE_STATUSES.map((s) => ({ value: s, label: ts(s) }))}
      />
      <PagedList
        connection={data?.liveSessions}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(sessions) => (
          <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>{t('session')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('when')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('orders')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('revenue')}</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {sessions.map((s) => (
                  <Table.Row key={s.id}>
                    <Table.Cell>
                      <Link asChild fontWeight="medium">
                        <NextLink href={href(`/live/${s.id}`)}>{text(s.title)}</NextLink>
                      </Link>
                      <Text fontSize="xs" color="fg.muted">
                        /l/{s.code} · {s.products.map((p) => text(p.product.name)).join(', ')}
                      </Text>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={LIVE_PALETTE[s.status]}>{ts(s.status)}</Badge>
                    </Table.Cell>
                    <Table.Cell whiteSpace="nowrap">
                      <HStack gap="1">
                        <Text>{dateTime(s.startedAt ?? s.startsAt)}</Text>
                        {(s.endedAt ?? s.endsAt) ? (
                          <Text>– {dateTime(s.endedAt ?? s.endsAt)}</Text>
                        ) : null}
                      </HStack>
                    </Table.Cell>
                    <Table.Cell textAlign="end">{s.results.orders}</Table.Cell>
                    <Table.Cell textAlign="end">
                      <Money amount={s.results.revenue} />
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}
      </PagedList>
    </Stack>
  );
}
