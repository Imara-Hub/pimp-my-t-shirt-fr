'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Table, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { EmptyText } from '@/components/admin/EmptyText';
import { LoadMore } from '@/components/admin/LoadMore';
import { QueryState } from '@/components/admin/QueryState';
import { StockMovementsDocument } from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** Stock movement history, newest first: all, one product's or one variant's. */
export function MovementsTable({
  variantId,
  productId,
}: {
  variantId?: string;
  productId?: string;
}) {
  const t = useTranslations('stock');
  const tt = useTranslations('enums.movementType');
  const tr = useTranslations('enums.stockReason');
  const when = useDateTime();
  const { data, error, refetch, fetchMore } = useQuery(StockMovementsDocument, {
    variables: { first: 30, variantId, productId },
  });
  const list = data?.stockMovements;
  if (!list) return <QueryState error={error} onRetry={() => void refetch()} />;
  if (list.edges.length === 0) return <EmptyText>{t('noMovements')}</EmptyText>;
  return (
    <Box>
      <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
        <Table.Root size="sm">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>{t('when')}</Table.ColumnHeader>
              <Table.ColumnHeader>{t('sku')}</Table.ColumnHeader>
              <Table.ColumnHeader>{t('type')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('onHandChange')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('reservedChange')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('onHandAfter')}</Table.ColumnHeader>
              <Table.ColumnHeader>{t('reason')}</Table.ColumnHeader>
              <Table.ColumnHeader>{t('by')}</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {list.edges.map(({ node: m }) => (
              <Table.Row key={m.id}>
                <Table.Cell whiteSpace="nowrap">{when(m.at)}</Table.Cell>
                <Table.Cell fontFamily="mono" fontSize="xs">
                  {m.sku}
                </Table.Cell>
                <Table.Cell>
                  <Badge>{tt(m.type)}</Badge>
                </Table.Cell>
                <Table.Cell textAlign="end">
                  {m.onHandChange ? signed(m.onHandChange) : '—'}
                </Table.Cell>
                <Table.Cell textAlign="end">
                  {m.reservedChange ? signed(m.reservedChange) : '—'}
                </Table.Cell>
                <Table.Cell textAlign="end">{m.onHandAfter}</Table.Cell>
                <Table.Cell>
                  {m.reason ? (tr.has(m.reason as never) ? tr(m.reason as never) : m.reason) : null}
                  {m.note ? (
                    <Text fontSize="xs" color="fg.muted">
                      {m.note}
                    </Text>
                  ) : null}
                  {m.reference ? (
                    <Text fontSize="xs" color="fg.muted">
                      {m.reference}
                    </Text>
                  ) : null}
                </Table.Cell>
                <Table.Cell>{m.actor?.name ?? t('system')}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
      <LoadMore pageInfo={list.pageInfo} onMore={(after) => fetchMore({ variables: { after } })} />
    </Box>
  );
}
