'use client';

import { useQuery } from '@apollo/client/react';
import { Badge, Box, Button, HStack, Link, Stack, Table, Tabs, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EmptyText } from '@/components/admin/EmptyText';
import { LoadMore } from '@/components/admin/LoadMore';
import { PageHeader } from '@/components/admin/PageHeader';
import { PILL_TAB, PILL_TAB_LIST } from '@/components/admin/PillTabs';
import { QueryState } from '@/components/admin/QueryState';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { LowStockDocument, type LowStockQuery } from '@/graphql/generated/graphql';
import { formatCount } from '@/lib/format';
import { useLocalized } from '@/lib/localized';
import { sizeLabel } from '@/lib/sizes';
import { MovementsTable } from './MovementsTable';
import { StockDialog } from './StockDialog';
import { PosStatusBar } from '@/features/admin-pos/PosStatusBar';
import { stockFromPos } from '@/features/admin-pos/pos-rules';

type LowRow = LowStockQuery['lowStock']['edges'][number]['node'];

/** The low-stock list (least available first) and the movement history. */
export function StockPage() {
  const t = useTranslations('stock');
  const tp = useTranslations('pos');
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const variantId = params.get('variant') ?? undefined;
  const productId = params.get('product') ?? undefined;
  const filtered = Boolean(variantId || productId);
  return (
    <>
      <PageHeader title={t('title')} intro={t('intro')} />
      <PosStatusBar note={tp('stockNote')} />
      <Tabs.Root defaultValue={filtered ? 'history' : 'low'} variant="plain" lazyMount>
        <Tabs.List {...PILL_TAB_LIST}>
          <Tabs.Trigger value="low" {...PILL_TAB}>
            {t('lowTab')}
          </Tabs.Trigger>
          <Tabs.Trigger value="history" {...PILL_TAB}>
            {t('historyTab')}
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="low" pt="5">
          <LowStockList />
        </Tabs.Content>
        <Tabs.Content value="history" pt="5">
          <Stack gap="3">
            {filtered ? (
              <HStack gap="3">
                <Text fontSize="sm">{variantId ? t('filteredVariant') : t('filteredProduct')}</Text>
                <Button
                  size="xs"
                  variant="outline"
                  rounded="full"
                  onClick={() => router.replace(pathname)}
                >
                  {t('showAll')}
                </Button>
              </HStack>
            ) : null}
            <MovementsTable
              key={`${variantId}-${productId}`}
              variantId={variantId}
              productId={productId}
            />
          </Stack>
        </Tabs.Content>
      </Tabs.Root>
    </>
  );
}

function LowStockList() {
  const t = useTranslations('stock');
  const tp = useTranslations('pos');
  const text = useLocalized();
  const href = useAdminHref();
  const [stocking, setStocking] = useState<LowRow | null>(null);
  const { data, error, refetch, fetchMore } = useQuery(LowStockDocument, {
    variables: { first: 30 },
  });
  const list = data?.lowStock;
  if (!list) return <QueryState error={error} onRetry={() => void refetch()} />;
  if (list.edges.length === 0) return <EmptyText>{t('noLowStock')}</EmptyText>;
  return (
    <Box>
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
              <Table.ColumnHeader>{t('product')}</Table.ColumnHeader>
              <Table.ColumnHeader>{t('variant')}</Table.ColumnHeader>
              <Table.ColumnHeader>{t('sku')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('onHand')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('reserved')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('available')}</Table.ColumnHeader>
              <Table.ColumnHeader />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {list.edges.map(({ node: v }) => {
              const colour = v.product.colours.find((c) => c.id === v.colourId);
              return (
                <Table.Row key={v.id}>
                  <Table.Cell>
                    <Link asChild fontWeight="bold">
                      <NextLink href={href(`/catalogue/${v.product.id}`)}>
                        {text(v.product.name)}
                      </NextLink>
                    </Link>
                  </Table.Cell>
                  <Table.Cell>
                    <HStack gap="2">
                      <Box
                        as="span"
                        px="2"
                        py="0.5"
                        rounded="md"
                        bg="bg.muted"
                        fontSize="xs"
                        fontWeight="bold"
                      >
                        {sizeLabel(v.size)}
                      </Box>
                      <Text as="span" fontSize="sm">
                        {text(colour?.name)}
                      </Text>
                    </HStack>
                  </Table.Cell>
                  <Table.Cell fontFamily="mono" fontSize="xs">
                    {v.sku}
                  </Table.Cell>
                  <Table.Cell textAlign="end">{formatCount(v.onHand)}</Table.Cell>
                  <Table.Cell textAlign="end">{formatCount(v.reserved)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    <Badge
                      colorPalette={v.available === 0 ? 'red' : 'orange'}
                      variant="solid"
                      rounded="full"
                      px="2.5"
                      fontSize="sm"
                    >
                      {v.available === 0 ? t('soldOut') : formatCount(v.available)}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell textAlign="end">
                    {stockFromPos(v) ? (
                      <Text as="span" fontSize="xs" color="fg.muted">
                        {tp('stockInPos')}
                      </Text>
                    ) : (
                      <Button size="xs" rounded="full" onClick={() => setStocking(v)}>
                        {t('changeStock')}
                      </Button>
                    )}
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
      <LoadMore pageInfo={list.pageInfo} onMore={(after) => fetchMore({ variables: { after } })} />
      {stocking ? (
        <StockDialog
          variant={list.edges.find((e) => e.node.id === stocking.id)?.node ?? stocking}
          open
          onClose={() => setStocking(null)}
        />
      ) : null}
    </Box>
  );
}
