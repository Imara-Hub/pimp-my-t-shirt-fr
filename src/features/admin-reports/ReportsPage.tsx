'use client';

import { useApolloClient, useQuery } from '@apollo/client/react';
import { apiLanguage } from '@/i18n/locales';
import {
  Box,
  Button,
  Field,
  Flex,
  HStack,
  Input,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
} from '@chakra-ui/react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { FormAlert } from '@/components/FormAlert';
import { EmptyText } from '@/components/admin/EmptyText';
import { FigureTile } from '@/components/admin/FigureTile';
import { Money } from '@/components/admin/Money';
import { PILL_TAB, PILL_TAB_LIST } from '@/components/admin/PillTabs';
import { PageHeader } from '@/components/admin/PageHeader';
import { QueryState } from '@/components/admin/QueryState';
import { FilterSelect, SwitchField } from '@/components/form/fields';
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
import { addDays, shopToday } from '@/lib/shop-dates';
import { sizeLabel, SIZES } from '@/lib/sizes';
import { defaultPeriod, periodInput, periodProblem, type PickedPeriod } from './report-period';

const SALES_CSV: Record<SalesGroup, ReportCsv> = {
  DAY: 'SALES_BY_DAY',
  CHANNEL: 'SALES_BY_CHANNEL',
  PAYMENT_METHOD: 'SALES_BY_PAYMENT_METHOD',
  ZONE: 'SALES_BY_ZONE',
};
type Quick = 'today' | 'd7' | 'd30' | 'month' | 'd90';
const QUICK: readonly Quick[] = ['today', 'd7', 'd30', 'month', 'd90'];

/** A ready-made period ending today (shop days). */
function quickPeriod(q: Quick): PickedPeriod {
  const today = shopToday();
  if (q === 'today') return { from: today, last: today };
  if (q === 'month') return { from: `${today.slice(0, 8)}01`, last: today };
  const days = q === 'd7' ? 7 : q === 'd30' ? 30 : 90;
  return { from: addDays(today, -(days - 1)), last: today };
}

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
      <Flex
        gap="4"
        wrap="wrap"
        align="end"
        bg="bg"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.muted"
        shadow="xs"
        p="4"
      >
        <Stack gap="1.5">
          <Text fontSize="xs" fontWeight="semibold" color="fg.muted">
            {t('quickPeriod')}
          </Text>
          <HStack gap="1.5" wrap="wrap">
            {QUICK.map((q) => {
              const p = quickPeriod(q);
              const on = p.from === period.from && p.last === period.last;
              return (
                <Button
                  key={q}
                  size="sm"
                  rounded="full"
                  variant={on ? 'solid' : 'outline'}
                  bg={on ? 'gray.900' : undefined}
                  color={on ? 'white' : undefined}
                  aria-pressed={on}
                  onClick={() => setPeriod(p)}
                >
                  {t(`quick.${q}`)}
                </Button>
              );
            })}
          </HStack>
        </Stack>
        <HStack gap="3" align="end" ms={{ lg: 'auto' }}>
          <Field.Root w="auto">
            <Field.Label fontSize="xs" color="fg.muted" fontWeight="semibold">
              {t('from')}
            </Field.Label>
            <Input
              size="sm"
              rounded="xl"
              type="date"
              value={period.from}
              onChange={(e) => setPeriod((p) => ({ ...p, from: e.target.value }))}
            />
          </Field.Root>
          <Field.Root w="auto">
            <Field.Label fontSize="xs" color="fg.muted" fontWeight="semibold">
              {t('last')}
            </Field.Label>
            <Input
              size="sm"
              rounded="xl"
              type="date"
              value={period.last}
              onChange={(e) => setPeriod((p) => ({ ...p, last: e.target.value }))}
            />
          </Field.Root>
        </HStack>
        <Text fontSize="xs" color="fg.muted" w="full">
          {t('periodHint')}
        </Text>
      </Flex>
      {problem ? <FormAlert status="warning">{t(`periodProblem.${problem}`)}</FormAlert> : null}
      <Tabs.Root defaultValue="sales" variant="plain" lazyMount>
        <Tabs.List {...PILL_TAB_LIST}>
          <Tabs.Trigger value="sales" {...PILL_TAB}>
            {t('tabs.sales')}
          </Tabs.Trigger>
          <Tabs.Trigger value="items" {...PILL_TAB}>
            {t('tabs.items')}
          </Tabs.Trigger>
          <Tabs.Trigger value="live" {...PILL_TAB}>
            {t('tabs.live')}
          </Tabs.Trigger>
          <Tabs.Trigger value="stock" {...PILL_TAB}>
            {t('tabs.stock')}
          </Tabs.Trigger>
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
        rounded="full"
        loading={action.pending}
        onClick={() =>
          void action.run(async () => {
            const { data } = await client.query({
              query: ReportCsvDocument,
              variables: {
                report,
                period: period ? periodInput(period) : undefined,
                language: apiLanguage(locale),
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
    <SimpleGrid columns={{ base: 2, md: 3, xl: 6 }} gap="3">
      {children}
    </SimpleGrid>
  );
}

function Tile({
  label,
  amount,
  help,
  tone,
}: {
  label: string;
  amount: number;
  help?: string;
  tone?: 'accent' | 'warn';
}) {
  return (
    <FigureTile
      label={label}
      value={<Money amount={amount} />}
      help={help}
      tone={tone === 'warn' && amount === 0 ? 'plain' : tone}
    />
  );
}

function SalesTab({ period }: { period: PickedPeriod }) {
  const t = useTranslations('reports.sales');
  const [groupBy, setGroupBy] = useState<SalesGroup>('DAY');
  const [hideQuiet, setHideQuiet] = useState(true);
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
        <HStack gap="4" wrap="wrap">
          {groupBy === 'DAY' ? (
            <SwitchField label={t('hideQuiet')} checked={hideQuiet} onChange={setHideQuiet} />
          ) : null}
          <CsvButton report={SALES_CSV[groupBy]} period={period} />
        </HStack>
      </HStack>
      {!report ? (
        <QueryState error={error} onRetry={() => void refetch()} />
      ) : (
        <>
          {/* Paid money and unpaid pay-on-delivery orders, side by side; refunds already taken off. */}
          <Tiles>
            <Tile
              label={t('sales')}
              amount={report.totals.sales}
              help={t('salesHelp')}
              tone="accent"
            />
            <Tile label={t('received')} amount={report.totals.received} />
            <Tile label={t('refunded')} amount={report.totals.refunded} />
            <Tile label={t('netReceived')} amount={report.totals.netReceived} help={t('netHelp')} />
            <Tile label={t('unpaidPayOnDelivery')} amount={report.totals.unpaidPayOnDelivery} />
            <Tile label={t('refundDue')} amount={report.totals.refundDue} tone="warn" />
          </Tiles>
          <SalesTable
            groupBy={groupBy}
            rows={groupBy === 'DAY' && hideQuiet ? report.rows.filter(hasActivity) : report.rows}
            totals={report.totals}
          />
        </>
      )}
    </Stack>
  );
}

/** A day with an order or any money moving (days with nothing can be hidden; totals stay the API's). */
export function hasActivity(r: SalesRowFieldsFragment): boolean {
  return r.orders > 0 || r.received > 0 || r.refunded > 0 || r.refundDue > 0 || r.unpaid > 0;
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
