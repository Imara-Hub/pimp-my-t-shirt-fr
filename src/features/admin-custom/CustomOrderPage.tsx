'use client';

import { useApolloClient, useQuery } from '@apollo/client/react';
import {
  Badge,
  Button,
  DataList,
  HStack,
  Link,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { FormAlert } from '@/components/FormAlert';
import { InfoRow } from '@/components/admin/InfoRow';
import { Money } from '@/components/admin/Money';
import { PageHeader } from '@/components/admin/PageHeader';
import { PageLoading } from '@/components/admin/PageLoading';
import { Section } from '@/components/admin/Section';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { useCan } from '@/features/admin-shell/use-staff';
import {
  CustomOrderDocument,
  CustomQuotePreviewDocument,
  DesignDownloadUrlDocument,
  type CustomOrderFieldsFragment,
} from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';
import { useDownloadSigned } from '@/lib/download-signed';
import { useLocalized } from '@/lib/localized';
import { sizeLabel } from '@/lib/sizes';
import { CustomActions } from './CustomActions';
import { CUSTOM_PALETTE } from './custom-rules';
import { useWithContact } from './use-with-contact';

export function CustomOrderPage({ id }: { id: string }) {
  const t = useTranslations('custom');
  const ts = useTranslations('enums.customStatus');
  const href = useAdminHref();
  const withContact = useWithContact();
  const { data, error, refetch } = useQuery(CustomOrderDocument, {
    variables: { id, withContact },
  });
  const order = data?.customOrder;
  const back = { href: href('/custom-orders'), label: t('title') };
  if (!order)
    return (
      <PageLoading title={t('order')} back={back} error={error} onRetry={() => void refetch()} />
    );
  return (
    <Stack gap="6">
      <PageHeader
        title={t('orderTitle', { number: order.number })}
        back={back}
        badge={<Badge colorPalette={CUSTOM_PALETTE[order.status]}>{ts(order.status)}</Badge>}
      />
      <CustomActions order={order} />
      <RequestSection order={order} />
      <QuoteSection order={order} />
      <BuyerSection order={order} />
      <HistorySection order={order} />
    </Stack>
  );
}

function RequestSection({ order }: { order: CustomOrderFieldsFragment }) {
  const t = useTranslations('custom');
  const tp = useTranslations('enums.printPosition');
  const text = useLocalized();
  const can = useCan();
  const client = useApolloClient();
  const design = useDownloadSigned();
  return (
    <Section
      title={t('request')}
      actions={
        // Designs are private: a signed link that expires in minutes (OWNER, MANAGER, PRINT_OPERATOR).
        can('customOrders.design') ? (
          <Button
            size="sm"
            variant="outline"
            loading={design.pending}
            onClick={() =>
              design.download(async () => {
                const { data } = await client.query({
                  query: DesignDownloadUrlDocument,
                  variables: { uploadId: order.designUploadId },
                  fetchPolicy: 'network-only',
                });
                return data?.designDownloadUrl.url;
              })
            }
          >
            {t('openDesign')}
          </Button>
        ) : null
      }
    >
      <Stack gap="4">
        {design.failure ? <FormAlert>{design.failure}</FormAlert> : null}
        <SimpleGrid columns={{ base: 1, md: 2 }} gap="6">
          <DataList.Root orientation="horizontal" size="sm">
            <InfoRow label={t('shirt')}>
              {text(order.productName)} · {text(order.colourName)}
            </InfoRow>
            <InfoRow label={t('sizes')}>
              {order.sizes.map((s) => `${sizeLabel(s.size)} × ${s.quantity}`).join(', ')}
            </InfoRow>
            <InfoRow label={t('units')}>{formatCount(order.units)}</InfoRow>
          </DataList.Root>
          <DataList.Root orientation="horizontal" size="sm">
            <InfoRow label={t('prints')}>
              {order.prints.map((p) => `${tp(p.position)} (${p.size})`).join(', ')}
            </InfoRow>
            <InfoRow label={t('notes')}>
              <Text whiteSpace="pre-wrap">{order.notes || '—'}</Text>
            </InfoRow>
          </DataList.Root>
        </SimpleGrid>
        {order.changeRequest ? (
          <FormAlert status="warning">
            {t('changeRequest', { message: order.changeRequest })}
          </FormAlert>
        ) : null}
        {order.rejectReason ? (
          <FormAlert status="info">
            {t('rejectedBecause', { reason: order.rejectReason })}
          </FormAlert>
        ) : null}
        {order.cancelReason ? (
          <FormAlert status="info">
            {t('cancelledBecause', { reason: order.cancelReason })}
          </FormAlert>
        ) : null}
      </Stack>
    </Section>
  );
}

function QuoteSection({ order }: { order: CustomOrderFieldsFragment }) {
  const t = useTranslations('custom.quote');
  const tc = useTranslations('enums.payChoice');
  const dateTime = useDateTime();
  const client = useApolloClient();
  const preview = useDownloadSigned();
  const q = order.quote;
  return (
    <Section title={t('title')}>
      {!q ? (
        <Text color="fg.muted">{t('none')}</Text>
      ) : (
        <Stack gap="4">
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="6">
            <DataList.Root orientation="horizontal" size="sm">
              <InfoRow label={t('version')}>{q.version}</InfoRow>
              <InfoRow label={t('shirtUnitPrice')}>
                <Money amount={q.shirtUnitPrice} />
              </InfoRow>
              <InfoRow label={t('printUnitPrice')}>
                <Money amount={q.printUnitPrice} />
              </InfoRow>
              <InfoRow label={t('designFee')}>
                <Money amount={q.designFee} />
              </InfoRow>
              <InfoRow label={t('deliveryFee')}>
                <Money amount={q.deliveryFee} />
              </InfoRow>
            </DataList.Root>
            <DataList.Root orientation="horizontal" size="sm">
              <InfoRow label={t('total')}>
                <Text fontWeight="semibold">
                  <Money amount={q.total} />
                </Text>
              </InfoRow>
              <InfoRow label={t('deposit')}>
                <Money amount={q.depositAmount} />
              </InfoRow>
              <InfoRow label={t('expiresAt')}>{dateTime(q.expiresAt)}</InfoRow>
              <InfoRow label={t('approval')}>
                {order.approval && order.approval.version === q.version
                  ? t('approved', {
                      choice: tc(order.approval.payChoice),
                      at: dateTime(order.approval.at),
                    })
                  : t('notApproved')}
              </InfoRow>
            </DataList.Root>
          </SimpleGrid>
          {q.note ? <Text fontSize="sm">{q.note}</Text> : null}
          <HStack>
            <Button
              size="sm"
              variant="outline"
              loading={preview.pending}
              onClick={() =>
                preview.download(async () => {
                  const { data } = await client.query({
                    query: CustomQuotePreviewDocument,
                    variables: { id: order.id },
                    fetchPolicy: 'network-only',
                  });
                  return data?.customOrder.quote?.preview.url;
                })
              }
            >
              {t('openPreview')}
            </Button>
          </HStack>
          {preview.failure ? <FormAlert>{preview.failure}</FormAlert> : null}
          {order.quotes.length > 1 ? (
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
                    <Table.ColumnHeader>{t('version')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('quotedAt')}</Table.ColumnHeader>
                    <Table.ColumnHeader textAlign="end">{t('total')}</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {order.quotes.map((v) => (
                    <Table.Row key={v.version}>
                      <Table.Cell>{v.version}</Table.Cell>
                      <Table.Cell>{dateTime(v.quotedAt)}</Table.Cell>
                      <Table.Cell textAlign="end">
                        <Money amount={v.total} />
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root>
            </Table.ScrollArea>
          ) : null}
        </Stack>
      )}
    </Section>
  );
}

function BuyerSection({ order }: { order: CustomOrderFieldsFragment }) {
  const t = useTranslations('custom');
  const tm = useTranslations('orders.method');
  const to = useTranslations('enums.orderStatus');
  const text = useLocalized();
  const href = useAdminHref();
  const { customer, delivery } = order;
  return (
    <Section title={t('buyerAndDelivery')}>
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="6">
        <DataList.Root orientation="horizontal" size="sm">
          <InfoRow label={t('buyer')}>{customer.name}</InfoRow>
          {customer.phone ? <InfoRow label={t('phone')}>{customer.phone}</InfoRow> : null}
          {customer.email ? <InfoRow label={t('email')}>{customer.email}</InfoRow> : null}
          <InfoRow label={t('publicCode')}>
            <Text fontFamily="mono">{order.publicCode}</Text>
          </InfoRow>
        </DataList.Root>
        <DataList.Root orientation="horizontal" size="sm">
          <InfoRow label={t('delivery')}>{tm(delivery.method)}</InfoRow>
          {delivery.address ? (
            <InfoRow label={t('address')}>
              {[delivery.address.area, delivery.address.street, delivery.address.landmark]
                .filter(Boolean)
                .join(', ')}
            </InfoRow>
          ) : null}
          {delivery.pickupAddress ? (
            <InfoRow label={t('pickupAt')}>{text(delivery.pickupAddress)}</InfoRow>
          ) : null}
          <InfoRow label={t('payment')}>
            {order.order ? (
              // From payment on, the money, balance and delivery are the order's.
              <Link asChild>
                <NextLink href={href(`/orders/${order.order.id}`)}>
                  {t('orderLink', { number: order.order.number, status: to(order.order.status) })}
                </NextLink>
              </Link>
            ) : (
              t('notPaid')
            )}
          </InfoRow>
          {order.order ? (
            <InfoRow label={t('balance')}>
              <Money amount={order.order.amountDue} />
            </InfoRow>
          ) : null}
        </DataList.Root>
      </SimpleGrid>
    </Section>
  );
}

function HistorySection({ order }: { order: CustomOrderFieldsFragment }) {
  const t = useTranslations('custom');
  const ts = useTranslations('enums.customStatus');
  const dateTime = useDateTime();
  return (
    <Section title={t('history')}>
      <Stack gap="1">
        {[...order.statusHistory].reverse().map((h, i) => (
          <Text key={i} fontSize="sm">
            {dateTime(h.at)} · {h.from ? `${ts(h.from)} → ` : ''}
            {ts(h.to)} ·{' '}
            {h.by === 'SYSTEM' ? t('bySystem') : h.by === 'BUYER' ? t('byBuyer') : t('byStaff')}
          </Text>
        ))}
      </Stack>
    </Section>
  );
}
