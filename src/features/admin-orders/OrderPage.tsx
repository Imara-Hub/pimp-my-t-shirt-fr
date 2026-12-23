'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  DataList,
  Grid,
  HStack,
  Link,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { EmptyText } from '@/components/admin/EmptyText';
import { InfoRow } from '@/components/admin/InfoRow';
import { Money } from '@/components/admin/Money';
import { PageHeader } from '@/components/admin/PageHeader';
import { PageLoading } from '@/components/admin/PageLoading';
import { Section } from '@/components/admin/Section';
import { FormAlert } from '@/components/FormAlert';
import { TextareaField } from '@/components/form/fields';
import { NOTIFICATION_PALETTE } from '@/features/admin-notifications/OutboxPage';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { useCan } from '@/features/admin-shell/use-staff';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import {
  AddOrderNoteDocument,
  OrderDocument,
  type OrderFieldsFragment,
  type PaymentFieldsFragment,
} from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts } from '@/lib/form/texts';
import { useLocalized } from '@/lib/localized';
import { useNotificationTemplate } from '@/lib/notification-template';
import { sizeLabel } from '@/lib/sizes';
import { CourierDialog, RefundDialog } from './OrderDialogs';
import { OrderActions } from './OrderActions';
import { noteSchema } from './order-forms';
import { OrderStatusBadge, PaymentStatusBadge } from './StatusBadges';

/** One order: next steps, items, money, buyer, delivery, payments, notes and history. */
export function OrderPage({ id }: { id: string }) {
  const t = useTranslations('orders');
  const href = useAdminHref();
  const withCost = useWithCost();
  const { data, error, refetch } = useQuery(OrderDocument, { variables: { id, withCost } });
  const order = data?.order;
  const back = { href: href('/orders'), label: t('title') };
  if (!order) {
    return (
      <PageLoading title={t('order')} back={back} error={error} onRetry={() => void refetch()} />
    );
  }
  return (
    <Stack gap="6">
      <PageHeader
        title={t('orderTitle', { number: order.number })}
        back={back}
        badge={
          <HStack gap="2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </HStack>
        }
        intro={t('publicCode', { code: order.publicCode })}
        actions={<OrderActions order={order} />}
      />
      <Grid templateColumns={{ base: '1fr', lg: '2fr 1fr' }} gap="6" alignItems="start">
        <Stack gap="6">
          <ItemsSection order={order} withCost={withCost} />
          <PaymentsSection order={order} />
          <NotesSection order={order} />
        </Stack>
        <Stack gap="6">
          <MoneySection order={order} />
          <BuyerSection order={order} />
          <DeliverySection order={order} />
          <HistorySection order={order} />
        </Stack>
      </Grid>
      <NotificationsSection order={order} />
    </Stack>
  );
}

function ItemsSection({ order, withCost }: { order: OrderFieldsFragment; withCost: boolean }) {
  const t = useTranslations('orders');
  const text = useLocalized();
  const href = useAdminHref();
  return (
    <Section title={t('items')}>
      <Table.ScrollArea>
        <Table.Root size="sm">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>{t('item')}</Table.ColumnHeader>
              <Table.ColumnHeader>{t('sku')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('unitPrice')}</Table.ColumnHeader>
              {withCost ? (
                <Table.ColumnHeader textAlign="end">{t('unitCost')}</Table.ColumnHeader>
              ) : null}
              <Table.ColumnHeader textAlign="end">{t('quantity')}</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{t('lineTotal')}</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {order.lines.map((line, i) => (
              <Table.Row key={`${line.variantId}-${i}`}>
                <Table.Cell>
                  <Link asChild>
                    <NextLink href={href(`/catalogue/${line.productId}`)}>
                      {text(line.productName)}
                    </NextLink>
                  </Link>
                  <Text fontSize="xs" color="fg.muted">
                    {text(line.colourName)} · {sizeLabel(line.size)}
                  </Text>
                </Table.Cell>
                <Table.Cell>{line.sku}</Table.Cell>
                <Table.Cell textAlign="end">
                  <Money amount={line.unitPrice} />
                </Table.Cell>
                {withCost ? (
                  <Table.Cell textAlign="end">
                    <Money amount={line.unitCost} />
                  </Table.Cell>
                ) : null}
                <Table.Cell textAlign="end">{line.quantity}</Table.Cell>
                <Table.Cell textAlign="end">
                  <Money amount={line.lineTotal} />
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
      {order.customOrder ? (
        <Text mt="3" fontSize="sm">
          <Link asChild>
            <NextLink href={href(`/custom-orders/${order.customOrder.id}`)}>
              {t('customOrder', { number: order.customOrder.number })}
            </NextLink>
          </Link>
        </Text>
      ) : null}
    </Section>
  );
}

/** Every amount as the API gives it (the browser never adds money up). */
function MoneySection({ order }: { order: OrderFieldsFragment }) {
  const t = useTranslations('orders');
  return (
    <Section title={t('money')}>
      <DataList.Root orientation="horizontal" size="sm">
        <InfoRow label={t('subtotal')}>
          <Money amount={order.subtotal} />
        </InfoRow>
        {order.discount > 0 ? (
          <InfoRow
            label={
              order.discountCode ? t('discountCode', { code: order.discountCode }) : t('discount')
            }
          >
            − <Money amount={order.discount} />
          </InfoRow>
        ) : null}
        {order.designFee > 0 ? (
          <InfoRow label={t('designFee')}>
            <Money amount={order.designFee} />
          </InfoRow>
        ) : null}
        <InfoRow label={t('deliveryFee')}>
          <Money amount={order.deliveryFee} />
        </InfoRow>
        <InfoRow label={<strong>{t('total')}</strong>}>
          <strong>
            <Money amount={order.total} />
          </strong>
        </InfoRow>
        <InfoRow label={t('amountPaid')}>
          <Money amount={order.amountPaid} />
        </InfoRow>
        {order.amountRefunded > 0 ? (
          <InfoRow label={t('amountRefunded')}>
            <Money amount={order.amountRefunded} />
          </InfoRow>
        ) : null}
        <InfoRow label={t('due')}>
          <Money amount={order.amountDue} />
        </InfoRow>
      </DataList.Root>
    </Section>
  );
}

function BuyerSection({ order }: { order: OrderFieldsFragment }) {
  const t = useTranslations('orders');
  const tm = useTranslations('enums.paymentMethod');
  const tc = useTranslations('enums.orderChannel');
  const href = useAdminHref();
  const can = useCan();
  return (
    <Section title={t('buyer')}>
      <DataList.Root size="sm">
        <InfoRow label={t('name')}>
          {can('customers.view') ? (
            <Link asChild>
              <NextLink href={href(`/customers/${order.customerId}`)}>
                {order.customer.name}
              </NextLink>
            </Link>
          ) : (
            order.customer.name
          )}
        </InfoRow>
        <InfoRow label={t('phone')}>{order.customer.phone}</InfoRow>
        {order.customer.email ? <InfoRow label={t('email')}>{order.customer.email}</InfoRow> : null}
        <InfoRow label={t('paymentMethod')}>{tm(order.paymentMethod)}</InfoRow>
        {order.paymentPhone && order.paymentPhone !== order.customer.phone ? (
          <InfoRow label={t('paymentPhone')}>{order.paymentPhone}</InfoRow>
        ) : null}
        <InfoRow label={t('channel')}>{tc(order.channel)}</InfoRow>
        <InfoRow label={t('language')}>{order.language.toUpperCase()}</InfoRow>
      </DataList.Root>
    </Section>
  );
}

function DeliverySection({ order }: { order: OrderFieldsFragment }) {
  const t = useTranslations('orders');
  const text = useLocalized();
  const [editing, setEditing] = useState(false);
  const { delivery, courier } = order;
  const isDelivery = delivery.method === 'DELIVERY';
  const canEditCourier = isDelivery && !['CANCELLED', 'EXPIRED', 'RETURNED'].includes(order.status);
  return (
    <Section
      title={t(`method.${delivery.method}`)}
      actions={
        canEditCourier ? (
          <Button size="xs" variant="outline" onClick={() => setEditing(true)}>
            {t('courier.edit')}
          </Button>
        ) : null
      }
    >
      <DataList.Root size="sm">
        {isDelivery ? (
          <>
            <InfoRow label={t('zone')}>{delivery.zoneName ? text(delivery.zoneName) : '—'}</InfoRow>
            {delivery.address ? (
              <InfoRow label={t('address')}>
                <Stack gap="0">
                  <span>{delivery.address.area}</span>
                  {delivery.address.street ? <span>{delivery.address.street}</span> : null}
                  {delivery.address.landmark ? (
                    <span>{t('landmark', { landmark: delivery.address.landmark })}</span>
                  ) : null}
                  {delivery.address.notes ? (
                    <Text color="fg.muted">{delivery.address.notes}</Text>
                  ) : null}
                </Stack>
              </InfoRow>
            ) : null}
            {delivery.estimatedDays ? (
              <InfoRow label={t('estimatedDays')}>
                {t('days', { min: delivery.estimatedDays.min, max: delivery.estimatedDays.max })}
              </InfoRow>
            ) : null}
            {delivery.freeDeliveryApplied ? (
              <InfoRow label={t('deliveryFee')}>
                <Badge colorPalette="green">{t('freeDelivery')}</Badge>
              </InfoRow>
            ) : null}
            <InfoRow label={t('courier.name')}>{courier?.name ?? '—'}</InfoRow>
            <InfoRow label={t('courier.trackingReference')}>
              {courier?.trackingReference ?? '—'}
            </InfoRow>
          </>
        ) : (
          <InfoRow label={t('pickupAddress')}>
            {delivery.pickupAddress ? text(delivery.pickupAddress) : '—'}
          </InfoRow>
        )}
      </DataList.Root>
      {editing ? (
        <CourierDialog order={order} ship={false} open onClose={() => setEditing(false)} />
      ) : null}
    </Section>
  );
}

function PaymentsSection({ order }: { order: OrderFieldsFragment }) {
  const t = useTranslations('orders');
  const tcm = useTranslations('enums.collectionMethod');
  const trm = useTranslations('enums.refundMethod');
  const dateTime = useDateTime();
  const empty = !order.collections.length && !order.payments.length && !order.refunds.length;
  return (
    <Section title={t('payments')}>
      {empty ? (
        <EmptyText>{t('noPayments')}</EmptyText>
      ) : (
        <Stack gap="5">
          {order.payments.length ? <OnlinePayments payments={order.payments} /> : null}
          {order.collections.length ? (
            <MoneyRows
              title={t('collections')}
              rows={order.collections.map((c) => ({
                id: c.id,
                amount: c.amount,
                what: tcm(c.method),
                reference: c.reference,
                by: c.by?.name,
                at: dateTime(c.at),
              }))}
            />
          ) : null}
          {order.refunds.length ? (
            <MoneyRows
              title={t('refunds')}
              rows={order.refunds.map((r) => ({
                id: r.id,
                amount: r.amount,
                what: trm(r.method),
                reference: r.reference,
                note: r.note,
                by: r.by?.name,
                at: dateTime(r.at),
              }))}
            />
          ) : null}
        </Stack>
      )}
    </Section>
  );
}

function MoneyRows({
  title,
  rows,
}: {
  title: string;
  rows: {
    id: string;
    amount: number;
    what: string;
    reference?: string | null;
    note?: string | null;
    by?: string;
    at: string;
  }[];
}) {
  const t = useTranslations('orders');
  return (
    <Box>
      <Text fontWeight="semibold" mb="2">
        {title}
      </Text>
      <Table.Root size="sm">
        <Table.Body>
          {rows.map((r) => (
            <Table.Row key={r.id}>
              <Table.Cell>
                <Money amount={r.amount} />
              </Table.Cell>
              <Table.Cell>
                {r.what}
                {r.reference ? ` · ${r.reference}` : ''}
                {r.note ? (
                  <Text fontSize="xs" color="fg.muted">
                    {r.note}
                  </Text>
                ) : null}
              </Table.Cell>
              <Table.Cell color="fg.muted" fontSize="xs">
                {r.at}
                {r.by ? ` · ${t('byName', { name: r.by })}` : ''}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Box>
  );
}

/** Mobile-money attempts (online payment). A refund-due attempt can be refunded by the OWNER. */
export function OnlinePayments({ payments }: { payments: readonly PaymentFieldsFragment[] }) {
  const t = useTranslations('orders');
  const ta = useTranslations('enums.paymentAttemptStatus');
  const dateTime = useDateTime();
  const can = useCan();
  const [refunding, setRefunding] = useState<PaymentFieldsFragment | null>(null);
  return (
    <Box>
      <Text fontWeight="semibold" mb="2">
        {t('online')}
      </Text>
      <Table.Root size="sm">
        <Table.Body>
          {payments.map((p) => (
            <Table.Row key={p.id}>
              <Table.Cell>
                <Money amount={p.amount} />
                {typeof p.reportedAmount === 'number' && p.reportedAmount !== p.amount ? (
                  <Text fontSize="xs" color="red.fg">
                    {t('reported')} <Money amount={p.reportedAmount} />
                  </Text>
                ) : null}
              </Table.Cell>
              <Table.Cell>
                <HStack gap="2" wrap="wrap">
                  <Badge>{ta(p.status)}</Badge>
                  {p.refundDue ? <Badge colorPalette="red">{t('refundDue')}</Badge> : null}
                  {p.refund ? <Badge colorPalette="purple">{t('refunded')}</Badge> : null}
                </HStack>
                <Text fontSize="xs" color="fg.muted">
                  {p.phone}
                  {p.providerReference ? ` · ${p.providerReference}` : ''}
                  {p.reportedCurrency && p.reportedCurrency !== p.currency
                    ? ` · ${p.reportedCurrency}`
                    : ''}
                  {p.note ? ` · ${p.note}` : ''}
                </Text>
              </Table.Cell>
              <Table.Cell color="fg.muted" fontSize="xs">
                {dateTime(p.settledAt ?? p.createdAt)}
              </Table.Cell>
              <Table.Cell textAlign="end">
                {p.refundDue && !p.refund && can('orders.refund') ? (
                  <Button size="xs" variant="outline" onClick={() => setRefunding(p)}>
                    {t('actions.refund')}
                  </Button>
                ) : null}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
      {refunding ? (
        <RefundDialog target={{ payment: refunding }} open onClose={() => setRefunding(null)} />
      ) : null}
    </Box>
  );
}

function NotesSection({ order }: { order: OrderFieldsFragment }) {
  const t = useTranslations('orders.notes');
  const texts = useFormTexts();
  const dateTime = useDateTime();
  const withCost = useWithCost();
  const schema = useMemo(() => noteSchema(texts), [texts]);
  const [add] = useMutation(AddOrderNoteDocument);
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { text: '' },
  });
  const { failure, onSubmit } = useApiForm(form, { success: t('added') });
  const submit = onSubmit(async ({ text }) => {
    await add({ variables: { id: order.id, text, withCost } });
    form.reset({ text: '' });
  });
  return (
    <Section title={t('title')}>
      <Stack gap="4">
        {order.notes.length === 0 ? <EmptyText>{t('empty')}</EmptyText> : null}
        {order.notes.map((n) => (
          <Box key={n.id} borderLeftWidth="3px" ps="3">
            <Text whiteSpace="pre-wrap">{n.text}</Text>
            <Text fontSize="xs" color="fg.muted">
              {dateTime(n.at)}
              {n.by ? ` · ${n.by.name}` : ''}
            </Text>
          </Box>
        ))}
        <form onSubmit={submit} noValidate>
          <Stack gap="2">
            {failure ? <FormAlert>{failure}</FormAlert> : null}
            <TextareaField
              {...form.register('text')}
              label={t('new')}
              hint={t('hint')}
              error={form.formState.errors.text?.message}
            />
            <Button type="submit" size="sm" alignSelf="start" loading={form.formState.isSubmitting}>
              {t('add')}
            </Button>
          </Stack>
        </form>
      </Stack>
    </Section>
  );
}

function HistorySection({ order }: { order: OrderFieldsFragment }) {
  const t = useTranslations('orders');
  const ts = useTranslations('enums.orderStatus');
  const dateTime = useDateTime();
  return (
    <Section title={t('history')}>
      <Stack gap="2" as="ol">
        {order.statusHistory.map((h, i) => (
          <Box as="li" key={i} listStyleType="none">
            <Text fontSize="sm">
              {h.from ? `${ts(h.from)} → ` : ''}
              <strong>{ts(h.to)}</strong>
            </Text>
            <Text fontSize="xs" color="fg.muted">
              {dateTime(h.at)} ·{' '}
              {h.by === 'SYSTEM' || h.by === 'BUYER' ? t(`by.${h.by}`) : t('by.STAFF')}
            </Text>
          </Box>
        ))}
        {order.cancelReason ? (
          <Text fontSize="sm">{t('cancelReason', { reason: order.cancelReason })}</Text>
        ) : null}
      </Stack>
    </Section>
  );
}

function NotificationsSection({ order }: { order: OrderFieldsFragment }) {
  const t = useTranslations('orders');
  const tn = useTranslations('enums.notificationStatus');
  const templateName = useNotificationTemplate();
  const dateTime = useDateTime();
  if (order.notifications.length === 0) return null;
  return (
    <Section title={t('notifications')}>
      <Table.ScrollArea>
        <Table.Root size="sm">
          <Table.Body>
            {order.notifications.map((n) => (
              <Table.Row key={n.id}>
                <Table.Cell>{templateName(n.template)}</Table.Cell>
                <Table.Cell>
                  {n.channel} · {n.to}
                </Table.Cell>
                <Table.Cell>
                  <Badge colorPalette={NOTIFICATION_PALETTE[n.status]}>{tn(n.status)}</Badge>
                </Table.Cell>
                <Table.Cell color="fg.muted" fontSize="xs">
                  {dateTime(n.sentAt ?? n.createdAt)}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
    </Section>
  );
}
