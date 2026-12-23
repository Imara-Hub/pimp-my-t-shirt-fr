'use client';

import { useApolloClient, useQuery } from '@apollo/client/react';
import {
  Box,
  Button,
  Field,
  HStack,
  Input,
  SimpleGrid,
  Stack,
  Stat,
  Table,
  Tabs,
  Text,
} from '@chakra-ui/react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { FormAlert } from '@/components/FormAlert';
import { EmptyText } from '@/components/admin/EmptyText';
import { Money } from '@/components/admin/Money';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { FilterSelect } from '@/components/form/fields';
import {
  ItemSalesReportDocument,
  LiveSessionReportDocument,
  ReportCsvDocument,
  SalesReportDocument,
  StockValueReportDocument,
  type ItemGroup,
  type ItemSalesRowFieldsFragment,
  type ReportCsv,
  type SalesGroup,
  type SalesRowFieldsFragment,
} from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useApiAction } from '@/lib/form/use-api-form';
import { useLocalized } from '@/lib/localized';
import { saveTextFile } from '@/lib/save-file';
import { sizeLabel, SIZES } from '@/lib/sizes';
import { defaultPeriod, periodInput, periodProblem, type PickedPeriod } from './report-period';

const SALES_CSV: Record<SalesGroup, ReportCsv> = {
  DAY: 'SALES_BY_DAY',
  CHANNEL: 'SALES_BY_CHANNEL',
  PAYMENT_METHOD: 'SALES_BY_PAYMENT_METHOD',
  ZONE: 'SALES_BY_ZONE',
};
const ITEM_CSV: Record<ItemGroup, ReportCsv> = {
  PRODUCT: 'SALES_BY_PRODUCT',
  SIZE: 'SALES_BY_SIZE',
  COLOUR: 'SALES_BY_COLOUR',
};

/** Reports (OWNER, MANAGER). Every number and total comes from the API; nothing is added up here. */
export function ReportsPage() {
  const t = useTranslations('reports');
  const [period, setPeriod] = useState<PickedPeriod>(() => defaultPeriod());
  const problem = periodProblem(period);
  return (
    <Stack gap="4">
      <PageHeader title={t('title')} intro={t('intro')} />
      <HStack gap="3" wrap="wrap" align="end">
        <Field.Root w="auto">
          <Field.Label fontSize="xs">{t('from')}</Field.Label>
          <Input
            size="sm"
            type="date"
            value={period.from}
            onChange={(e) => setPeriod((p) => ({ ...p, from: e.target.value }))}
          />
        </Field.Root>
        <Field.Root w="auto">
          <Field.Label fontSize="xs">{t('last')}</Field.Label>
          <Input
            size="sm"
            type="date"
            value={period.last}
            onChange={(e) => setPeriod((p) => ({ ...p, last: e.target.value }))}
          />
        </Field.Root>
        <Text fontSize="xs" color="fg.muted" pb="2">
          {t('periodHint')}
        </Text>
      </HStack>
      {problem ? <FormAlert status="warning">{t(`periodProblem.${problem}`)}</FormAlert> : null}
      <Tabs.Root defaultValue="sales" variant="line" lazyMount>
        <Tabs.List>
          <Tabs.Trigger value="sales">{t('tabs.sales')}</Tabs.Trigger>
          <Tabs.Trigger value="items">{t('tabs.items')}</Tabs.Trigger>
          <Tabs.Trigger value="live">{t('tabs.live')}</Tabs.Trigger>
          <Tabs.Trigger value="stock">{t('tabs.stock')}</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="sales">{problem ? null : <SalesTab period={period} />}</Tabs.Content>
        <Tabs.Content value="items">{problem ? null : <ItemsTab period={period} />}</Tabs.Content>
        <Tabs.Content value="live">{problem ? null : <LiveTab period={period} />}</Tabs.Content>
        <Tabs.Content value="stock">
          <StockTab />
        </Tabs.Content>
      </Tabs.Root>
    </Stack>
  );
}

/** "Download CSV": the API makes the file (names in the dashboard language). */
function CsvButton({ report, period }: { report: ReportCsv; period?: PickedPeriod }) {
  const t = useTranslations('reports');
  const locale = useLocale();
  const client = useApolloClient();
  const action = useApiAction();
  return (
    <Stack gap="1" align="end">
      <Button
        size="sm"
        variant="outline"
        loading={action.pending}
        onClick={() =>
          void action.run(async () => {
            const { data } = await client.query({
              query: ReportCsvDocument,
              variables: {
                report,
                period: period ? periodInput(period) : undefined,
                language: locale === 'en' ? 'EN' : 'SW',
              },
              fetchPolicy: 'network-only',
            });
            if (data) saveTextFile(data.reportCsv);
          })
        }
      >
        {t('csv')}
      </Button>
      {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
    </Stack>
  );
}

function Tiles({ children }: { children: ReactNode }) {
  return (
    <SimpleGrid columns={{ base: 2, md: 3, lg: 6 }} gap="3">
      {children}
    </SimpleGrid>
  );
}

function Tile({ label, amount, help }: { label: string; amount: number; help?: string }) {
  return (
    <Stat.Root borderWidth="1px" rounded="md" p="3" bg="bg">
      <Stat.Label>{label}</Stat.Label>
      <Stat.ValueText fontSize="lg">
        <Money amount={amount} />
      </Stat.ValueText>
      {help ? <Stat.HelpText fontSize="xs">{help}</Stat.HelpText> : null}
    </Stat.Root>
  );
}

function SalesTab({ period }: { period: PickedPeriod }) {
  const t = useTranslations('reports.sales');
  const [groupBy, setGroupBy] = useState<SalesGroup>('DAY');
  const { data, error, refetch } = useQuery(SalesReportDocument, {
    variables: { period: periodInput(period), groupBy },
  });
  const report = data?.salesReport;
  return (
    <Stack gap="4" pt="4">
      <HStack justify="space-between" align="end" wrap="wrap">
        <FilterSelect
          label={t('groupBy')}
          allLabel={null}
          value={groupBy}
          onChange={(v) => setGroupBy(v as SalesGroup)}
          options={(['DAY', 'CHANNEL', 'PAYMENT_METHOD', 'ZONE'] as const).map((g) => ({
            value: g,
            label: t(`group.${g}`),
          }))}
        />
        <CsvButton report={SALES_CSV[groupBy]} period={period} />
      </HStack>
      {!report ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          {/* Paid money and unpaid pay-on-delivery orders, side by side; refunds already taken off. */}
          <Tiles>
            <Tile label={t('sales')} amount={report.totals.sales} help={t('salesHelp')} />
            <Tile label={t('received')} amount={report.totals.received} />
            <Tile label={t('refunded')} amount={report.totals.refunded} />
            <Tile label={t('netReceived')} amount={report.totals.netReceived} help={t('netHelp')} />
            <Tile label={t('unpaidPayOnDelivery')} amount={report.totals.unpaidPayOnDelivery} />
            <Tile label={t('refundDue')} amount={report.totals.refundDue} />
          </Tiles>
          <SalesTable groupBy={groupBy} rows={report.rows} totals={report.totals} />
        </>
      )}
    </Stack>
  );
}

function useSalesKey(groupBy: SalesGroup) {
  const tc = useTranslations('enums.orderChannel');
  const tp = useTranslations('enums.paymentMethod');
  const t = useTranslations('reports.sales');
  const text = useLocalized();
  return (row: SalesRowFieldsFragment): string => {
    if (row.label) return text(row.label);
    if (groupBy === 'CHANNEL') return tc(row.key as Parameters<typeof tc>[0]);
    if (groupBy === 'PAYMENT_METHOD') return tp(row.key as Parameters<typeof tp>[0]);
    if (groupBy === 'ZONE' && row.key === 'PICKUP') return t('pickup');
    return row.key;
  };
}

function SalesTable({
  groupBy,
  rows,
  totals,
}: {
  groupBy: SalesGroup;
  rows: readonly SalesRowFieldsFragment[];
  totals: SalesRowFieldsFragment;
}) {
  const t = useTranslations('reports.sales');
  const name = useSalesKey(groupBy);
  if (rows.length === 0) return <EmptyText>{t('empty')}</EmptyText>;
  const cells = (r: SalesRowFieldsFragment) => (
    <>
      <Table.Cell textAlign="end">{formatCount(r.orders)}</Table.Cell>
      <Table.Cell textAlign="end">{formatCount(r.units)}</Table.Cell>
      <Table.Cell textAlign="end">
        <Money amount={r.itemsRevenue} />
      </Table.Cell>
      <Table.Cell textAlign="end">
        <Money amount={r.discounts} />
      </Table.Cell>
      <Table.Cell textAlign="end">
        <Money amount={r.deliveryFees} />
      </Table.Cell>
      <Table.Cell textAlign="end">
        <Money amount={r.sales} />
      </Table.Cell>
      <Table.Cell textAlign="end">
        <Money amount={r.netReceived} />
      </Table.Cell>
      <Table.Cell textAlign="end">
        <Money amount={r.unpaid} />
      </Table.Cell>
      <Table.Cell textAlign="end">
        <Money amount={r.refundDue} />
      </Table.Cell>
    </>
  );
  return (
    <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>{t(`group.${groupBy}`)}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('orders')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('units')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('itemsRevenue')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('discounts')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('deliveryFees')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('sales')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('netReceived')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('unpaid')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('refundDue')}</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((r) => (
            <Table.Row key={r.key}>
              <Table.Cell whiteSpace="nowrap">{name(r)}</Table.Cell>
              {cells(r)}
            </Table.Row>
          ))}
        </Table.Body>
        <Table.Footer>
          <Table.Row fontWeight="semibold" data-testid="totals">
            <Table.Cell>{t('total')}</Table.Cell>
            {cells(totals)}
          </Table.Row>
        </Table.Footer>
      </Table.Root>
    </Table.ScrollArea>
  );
}

function ItemsTab({ period }: { period: PickedPeriod }) {
  const t = useTranslations('reports.items');
  const [groupBy, setGroupBy] = useState<ItemGroup>('PRODUCT');
  const [top, setTop] = useState('');
  const { data, error, refetch } = useQuery(ItemSalesReportDocument, {
    variables: { period: periodInput(period), groupBy, first: top ? Number(top) : undefined },
  });
  const report = data?.itemSalesReport;
  return (
    <Stack gap="4" pt="4">
      <HStack justify="space-between" align="end" wrap="wrap">
        <HStack gap="3" align="end">
          <FilterSelect
            label={t('groupBy')}
            allLabel={null}
            value={groupBy}
            onChange={(v) => setGroupBy(v as ItemGroup)}
            options={(['PRODUCT', 'SIZE', 'COLOUR'] as const).map((g) => ({
              value: g,
              label: t(`group.${g}`),
            }))}
          />
          <FilterSelect
            label={t('show')}
            allLabel={t('all')}
            value={top}
            onChange={setTop}
            options={['5', '10', '20'].map((n) => ({ value: n, label: t('top', { n }) }))}
          />
        </HStack>
        <CsvButton report={ITEM_CSV[groupBy]} period={period} />
      </HStack>
      {!report ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : report.rows.length === 0 ? (
        <EmptyText>{t('empty')}</EmptyText>
      ) : (
        <ItemsTable groupBy={groupBy} rows={report.rows} totals={report.totals} />
      )}
    </Stack>
  );
}

function ItemsTable({
  groupBy,
  rows,
  totals,
}: {
  groupBy: ItemGroup;
  rows: readonly ItemSalesRowFieldsFragment[];
  totals: ItemSalesRowFieldsFragment;
}) {
  const t = useTranslations('reports.items');
  const text = useLocalized();
  const name = (r: ItemSalesRowFieldsFragment) => {
    if (r.label) return text(r.label);
    if (r.product) return text(r.product.name);
    const size = SIZES.find((s) => s === r.key);
    if (groupBy === 'SIZE' && size) return sizeLabel(size);
    return r.key;
  };
  const cells = (r: ItemSalesRowFieldsFragment) => (
    <>
      <Table.Cell textAlign="end">{formatCount(r.units)}</Table.Cell>
      <Table.Cell textAlign="end">{formatCount(r.liveUnits)}</Table.Cell>
      <Table.Cell textAlign="end">{formatCount(r.orders)}</Table.Cell>
      <Table.Cell textAlign="end">
        <Money amount={r.itemsRevenue} />
      </Table.Cell>
      <Table.Cell textAlign="end">
        <Money amount={r.itemsCost} />
        {r.unitsWithoutCost ? (
          <Text fontSize="xs" color="fg.muted">
            {t('withoutCost', { count: r.unitsWithoutCost })}
          </Text>
        ) : null}
      </Table.Cell>
    </>
  );
  return (
    <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>{t(`group.${groupBy}`)}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('units')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('liveUnits')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('orders')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('itemsRevenue')}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t('itemsCost')}</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rows.map((r) => (
            <Table.Row key={r.key}>
              <Table.Cell>{name(r)}</Table.Cell>
              {cells(r)}
            </Table.Row>
          ))}
        </Table.Body>
        <Table.Footer>
          <Table.Row fontWeight="semibold" data-testid="totals">
            <Table.Cell>{t('total')}</Table.Cell>
            {cells(totals)}
          </Table.Row>
        </Table.Footer>
      </Table.Root>
    </Table.ScrollArea>
  );
}

function LiveTab({ period }: { period: PickedPeriod }) {
  const t = useTranslations('reports.live');
  const text = useLocalized();
  const dateTime = useDateTime();
  const { data, error, refetch } = useQuery(LiveSessionReportDocument, {
    variables: { period: periodInput(period) },
  });
  const sessions = data?.liveSessionReport;
  return (
    <Stack gap="4" pt="4">
      <HStack justify="space-between">
        <Text fontSize="sm" color="fg.muted">
          {t('intro')}
        </Text>
        <CsvButton report="LIVE_SESSIONS" period={period} />
      </HStack>
      {!sessions ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : sessions.length === 0 ? (
        <EmptyText>{t('empty')}</EmptyText>
      ) : (
        <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t('session')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('visits')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('orders')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('units')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('revenue')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('paid')}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t('unpaid')}</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {sessions.map((s) => (
                <Table.Row key={s.id}>
                  <Table.Cell>
                    <Text fontWeight="medium">{text(s.title)}</Text>
                    <Text fontSize="xs" color="fg.muted">
                      {dateTime(s.startedAt)} – {s.endedAt ? dateTime(s.endedAt) : t('stillLive')}
                    </Text>
                  </Table.Cell>
                  <Table.Cell textAlign="end">{formatCount(s.results.visits)}</Table.Cell>
                  <Table.Cell textAlign="end">{formatCount(s.results.orders)}</Table.Cell>
                  <Table.Cell textAlign="end">{formatCount(s.results.units)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    <Money amount={s.results.revenue} />
                  </Table.Cell>
                  <Table.Cell textAlign="end">
                    <Money amount={s.results.paidRevenue} />
                  </Table.Cell>
                  <Table.Cell textAlign="end">
                    <Money amount={s.results.unpaidRevenue} />
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
    </Stack>
  );
}

function StockTab() {
  const t = useTranslations('reports.stock');
  const text = useLocalized();
  const { data, error, refetch } = useQuery(StockValueReportDocument);
  const report = data?.stockValueReport;
  return (
    <Stack gap="4" pt="4">
      <HStack justify="space-between">
        <Text fontSize="sm" color="fg.muted">
          {t('intro')}
        </Text>
        <CsvButton report="STOCK_VALUE" />
      </HStack>
      {!report ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : (
        <Box>
          <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>{t('product')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('units')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('costValue')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('retailValue')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('unitsWithoutCost')}</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {report.rows.map((r, i) => (
                  <Table.Row key={r.product?.id ?? i}>
                    <Table.Cell>{text(r.productName)}</Table.Cell>
                    <Table.Cell textAlign="end">{formatCount(r.units)}</Table.Cell>
                    <Table.Cell textAlign="end">
                      <Money amount={r.costValue} />
                    </Table.Cell>
                    <Table.Cell textAlign="end">
                      <Money amount={r.retailValue} />
                    </Table.Cell>
                    <Table.Cell textAlign="end">{formatCount(r.unitsWithoutCost)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
              <Table.Footer>
                <Table.Row fontWeight="semibold" data-testid="totals">
                  <Table.Cell>{t('total')}</Table.Cell>
                  <Table.Cell textAlign="end">{formatCount(report.totals.units)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    <Money amount={report.totals.costValue} />
                  </Table.Cell>
                  <Table.Cell textAlign="end">
                    <Money amount={report.totals.retailValue} />
                  </Table.Cell>
                  <Table.Cell textAlign="end">
                    {formatCount(report.totals.unitsWithoutCost)}
                  </Table.Cell>
                </Table.Row>
              </Table.Footer>
            </Table.Root>
          </Table.ScrollArea>
        </Box>
      )}
    </Stack>
  );
}
