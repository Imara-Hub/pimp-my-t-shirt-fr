'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Link, Table, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { PagedList } from '@/components/admin/PagedList';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { StockMovementsDocument } from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';

/** The API's reference for stock held or sent for an order (`order:<id>`): its order id. */
const ORDER_REFERENCE = /^order:([a-f0-9]{24})$/;

export function referencedOrder(reference: string | null | undefined): string | null {
  return ORDER_REFERENCE.exec(reference ?? '')?.[1] ?? null;
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** One colour per movement kind: stock in, out, held, given back. */
const TYPE_PALETTE: Record<string, string> = {
  RECEIVE: 'green',
  ADJUST: 'blue',
  WRITE_OFF: 'red',
  RESERVE: 'orange',
  RELEASE: 'gray',
  COMMIT: 'purple',
};

function Change({ n }: { n: number }) {
  if (!n)
    return (
      <Text as="span" color="fg.subtle">
        —
      </Text>
    );
  return (
    <Text as="span" fontWeight="bold" color={n > 0 ? 'green.fg' : 'red.fg'}>
      {signed(n)}
    </Text>
  );
}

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
  return (
    <PagedList
      connection={list}
      error={error}
      onRetry={() => void refetch()}
      empty={t('noMovements')}
      onMore={(after) => fetchMore({ variables: { after } })}
    >
      {(nodes) => (
        <>
          <Table.ScrollArea
            borderWidth="1px"
            borderColor="border.muted"
            rounded="2xl"
            bg="bg"
            shadow="xs"
          >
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
                {nodes.map((m) => (
                  <Table.Row key={m.id}>
                    <Table.Cell whiteSpace="nowrap" fontSize="sm" color="fg.muted">
                      {when(m.at)}
                    </Table.Cell>
                    <Table.Cell fontFamily="mono" fontSize="xs">
                      {m.sku}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={TYPE_PALETTE[m.type] ?? 'gray'} rounded="full" px="2.5">
                        {tt(m.type)}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell textAlign="end">
                      <Change n={m.onHandChange} />
                    </Table.Cell>
                    <Table.Cell textAlign="end">
                      <Change n={m.reservedChange} />
                    </Table.Cell>
                    <Table.Cell textAlign="end" fontWeight="semibold">
                      {m.onHandAfter}
                    </Table.Cell>
                    <Table.Cell>
                      {m.reason
                        ? tr.has(m.reason as never)
                          ? tr(m.reason as never)
                          : m.reason
                        : null}
                      {m.note ? (
                        <Text fontSize="xs" color="fg.muted">
                          {m.note}
                        </Text>
                      ) : null}
                      <Reference reference={m.reference} />
                    </Table.Cell>
                    <Table.Cell>{m.actor?.name ?? t('system')}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        </>
      )}
    </PagedList>
  );
}

/** An order's reference links to the order; any other reference (an invoice number) is text. */
function Reference({ reference }: { reference: string | null | undefined }) {
  const t = useTranslations('stock');
  const href = useAdminHref();
  if (!reference) return null;
  const orderId = referencedOrder(reference);
  if (orderId) {
    return (
      <Link asChild fontSize="xs" fontWeight="semibold" display="block">
        <NextLink href={href(`/orders/${orderId}`)}>{t('openOrder')} →</NextLink>
      </Link>
    );
  }
  return (
    <Text fontSize="xs" color="fg.muted">
      {reference}
    </Text>
  );
}
