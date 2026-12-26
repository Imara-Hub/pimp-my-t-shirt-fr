'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import {
  Avatar,
  Badge,
  Box,
  Button,
  DataList,
  Flex,
  Grid,
  Heading,
  HStack,
  Link,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { useMemo, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { EmptyText } from '@/components/admin/EmptyText';
import { InfoRow } from '@/components/admin/InfoRow';
import { Money } from '@/components/admin/Money';
import { PageLoading } from '@/components/admin/PageLoading';
import { Section } from '@/components/admin/Section';
import { FormAlert } from '@/components/FormAlert';
import { TextareaField } from '@/components/form/fields';
import { NOTIFICATION_PALETTE } from '@/features/admin-notifications/OutboxPage';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { NAV_ICONS } from '@/features/admin-shell/NavIcons';
import { useCan } from '@/features/admin-shell/use-staff';
import { useWithCost } from '@/features/admin-shell/use-with-cost';
import {
  AddOrderNoteDocument,
  OrderDocument,
  type OrderFieldsFragment,
  type OrderStatus,
  type PaymentFieldsFragment,
} from '@/graphql/generated/graphql';
import { isClosedUnsold, stillOwed } from './order-rules';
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
      <OrderHeader order={order} back={back} />
      <Progress order={order} />
      <Grid
        templateColumns={{ base: '1fr', lg: 'minmax(0, 2fr) minmax(0, 1fr)' }}
        gap="6"
        alignItems="start"
      >
        <Stack gap="6" minW="0">
          <ItemsSection order={order} withCost={withCost} />
          <PaymentsSection order={order} />
          <NotesSection order={order} />
        </Stack>
        <Stack gap="6" minW="0">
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

const ACCENT = '#ffc53d';

/** The order's card: number, badges, codes, the total and what is still due, and next steps. */
function OrderHeader({
  order,
  back,
}: {
  order: OrderFieldsFragment;
  back: { href: string; label: string };
}) {
  const t = useTranslations('orders');
  const tc = useTranslations('enums.orderChannel');
  const dateTime = useDateTime();
  return (
    <Stack gap="4">
      <Link
        asChild
        alignSelf="start"
        fontSize="sm"
        fontWeight="medium"
        color="fg.muted"
        _hover={{ color: 'fg', textDecoration: 'none' }}
      >
        <NextLink href={back.href}>← {back.label}</NextLink>
      </Link>
      <Box
        bg="bg"
        rounded="2xl"
        borderWidth="1px"
        borderColor="border.muted"
        shadow="xs"
        p={{ base: '5', md: '6' }}
      >
        <Flex gap="6" direction={{ base: 'column', md: 'row' }} justify="space-between">
          <Stack gap="3" minW="0">
            <HStack gap="3" wrap="wrap">
              <Heading
                as="h1"
                fontSize={{ base: '2xl', md: '3xl' }}
                fontWeight="black"
                letterSpacing="-0.02em"
              >
                {t('orderTitle', { number: order.number })}
              </Heading>
              {order.channel === 'TIKTOK_LIVE' ? (
                <Badge colorPalette="red" variant="solid" rounded="full" px="2.5">
                  {tc(order.channel)}
                </Badge>
              ) : null}
            </HStack>
            <HStack gap="2" wrap="wrap">
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
            </HStack>
            <HStack gap="4" wrap="wrap" fontSize="sm" color="fg.muted">
              <Text>{t('publicCode', { code: order.publicCode })}</Text>
              <Text>{t('placedAt', { when: dateTime(order.createdAt) })}</Text>
            </HStack>
          </Stack>
          <Stack gap="1" textAlign={{ md: 'end' }} flexShrink={0}>
            <Text
              fontSize="xs"
              fontWeight="semibold"
              color="fg.muted"
              textTransform="uppercase"
              letterSpacing="0.1em"
            >
              {t('total')}
            </Text>
            <Text
              fontSize={{ base: '2xl', md: '3xl' }}
              fontWeight="black"
              letterSpacing="-0.02em"
              lineHeight="1"
            >
              <Money amount={order.total} />
            </Text>
            {stillOwed(order) ? (
              <Text fontSize="sm" color="orange.fg" fontWeight="semibold">
                {t('due')}: <Money amount={order.amountDue} />
              </Text>
            ) : order.paymentStatus === 'PAID' ? (
              <Text fontSize="sm" color="green.fg" fontWeight="semibold">
                {t('fullyPaid')}
              </Text>
            ) : null}
          </Stack>
        </Flex>
        <Box mt="5" pt="5" borderTopWidth="1px" borderColor="border.muted">
          <OrderActions order={order} />
        </Box>
      </Box>
    </Stack>
  );
}

/** The usual path for this order's delivery method; steps already reached are filled in. */
function Progress({ order }: { order: OrderFieldsFragment }) {
  const t = useTranslations('orders');
  const ts = useTranslations('enums.orderStatus');
  const path: OrderStatus[] =
    order.delivery.method === 'PICKUP'
      ? ['PENDING', 'CONFIRMED', 'PACKED', 'READY_FOR_PICKUP', 'PICKED_UP']
      : ['PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'];
  const reached = new Set<OrderStatus>([order.status, ...order.statusHistory.map((h) => h.to)]);
  const current = path.indexOf(order.status);
  const last = Math.max(current, ...path.map((s, i) => (reached.has(s) ? i : -1)));
  const offPath = current === -1;
  return (
    <Box
      bg="bg"
      rounded="2xl"
      borderWidth="1px"
      borderColor="border.muted"
      shadow="xs"
      px={{ base: '4', md: '6' }}
      py="5"
    >
      {offPath ? (
        <HStack gap="3" mb="4">
          <OrderStatusBadge status={order.status} />
          <Text fontSize="sm" color="fg.muted">
            {t('offPath')}
          </Text>
        </HStack>
      ) : null}
      <Box as="ol" display="flex" listStyleType="none" m="0" p="0" aria-label={t('progress')}>
        {path.map((step, i) => {
          const done = i <= last;
          const now = i === current;
          return (
            <Box
              as="li"
              key={step}
              flex="1"
              position="relative"
              textAlign="center"
              aria-current={now ? 'step' : undefined}
            >
              {i > 0 ? (
                <Box
                  position="absolute"
                  top="4"
                  insetEnd="50%"
                  w="100%"
                  h="2px"
                  bg={done ? 'gray.900' : 'border'}
                  _dark={{ bg: done ? 'gray.100' : 'border' }}
                  aria-hidden="true"
                />
              ) : null}
              <Box
                position="relative"
                mx="auto"
                boxSize="8"
                rounded="full"
                display="grid"
                placeItems="center"
                fontSize="xs"
                fontWeight="bold"
                bg={now ? ACCENT : done ? 'gray.900' : 'bg'}
                color={now ? 'gray.900' : done ? 'white' : 'fg.muted'}
                borderWidth="2px"
                borderColor={now ? ACCENT : done ? 'gray.900' : 'border'}
                shadow={now ? '0 0 0 4px rgb(255 197 61 / 0.3)' : undefined}
                aria-hidden="true"
              >
                {done && !now ? '✓' : i + 1}
              </Box>
              <Text
                mt="2"
                fontSize={{ base: '2xs', md: 'xs' }}
                fontWeight={now ? 'bold' : 'medium'}
                color={done ? 'fg' : 'fg.muted'}
                px="1"
              >
                {ts(step)}
              </Text>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

function ItemsSection({ order, withCost }: { order: OrderFieldsFragment; withCost: boolean }) {
  const t = useTranslations('orders');
  const text = useLocalized();
  const href = useAdminHref();
  return (
    <Section
      title={t('items')}
      actions={
        <Badge rounded="full">
          {t('itemCount', { n: order.lines.reduce((n, l) => n + l.quantity, 0) })}
        </Badge>
      }
    >
      <Stack gap="0">
        {order.lines.map((line, i) => (
          <Flex
            key={`${line.variantId}-${i}`}
            gap="4"
            py="4"
            align="center"
            borderTopWidth={i > 0 ? '1px' : '0'}
            borderColor="border.muted"
          >
            <Box
              display="grid"
              placeItems="center"
              boxSize="12"
              flexShrink={0}
              rounded="xl"
              bg="bg.muted"
              color="fg.muted"
              aria-hidden="true"
            >
              {NAV_ICONS.catalogue}
            </Box>
            <Stack gap="0.5" flex="1" minW="0">
              <Link asChild fontWeight="semibold">
                <NextLink href={href(`/catalogue/${line.productId}`)}>
                  {text(line.productName)}
                </NextLink>
              </Link>
              <Text fontSize="sm" color="fg.muted">
                {text(line.colourName)} · {sizeLabel(line.size)} · {t('sku')} {line.sku}
              </Text>
              {withCost ? (
                <Text fontSize="xs" color="fg.muted">
                  {t('unitCost')}: <Money amount={line.unitCost} />
                </Text>
              ) : null}
            </Stack>
            <Stack gap="0" textAlign="end" flexShrink={0}>
              <Text fontWeight="bold">
                <Money amount={line.lineTotal} />
              </Text>
              <Text fontSize="xs" color="fg.muted">
                {line.quantity} × <Money amount={line.unitPrice} />
              </Text>
            </Stack>
          </Flex>
        ))}
      </Stack>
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
      <Stack gap="2.5" fontSize="sm">
        <MoneyLine label={t('subtotal')} amount={order.subtotal} />
        {order.discount > 0 ? (
          <MoneyLine
            label={
              order.discountCode ? t('discountCode', { code: order.discountCode }) : t('discount')
            }
            amount={order.discount}
            minus
          />
        ) : null}
        {order.designFee > 0 ? <MoneyLine label={t('designFee')} amount={order.designFee} /> : null}
        <MoneyLine label={t('deliveryFee')} amount={order.deliveryFee} />
        <HStack
          justify="space-between"
          pt="3"
          mt="1"
          borderTopWidth="1px"
          borderStyle="dashed"
          borderColor="border"
        >
          <Text fontWeight="bold">{t('total')}</Text>
          <Text fontWeight="black" fontSize="lg">
            <Money amount={order.total} />
          </Text>
        </HStack>
        <MoneyLine label={t('amountPaid')} amount={order.amountPaid} />
        {order.amountRefunded > 0 ? (
          <MoneyLine label={t('amountRefunded')} amount={order.amountRefunded} />
        ) : null}
        {isClosedUnsold(order.status) ? null : (
          <HStack
            justify="space-between"
            mt="1"
            px="3"
            py="2.5"
            rounded="xl"
            bg={stillOwed(order) ? 'orange.subtle' : 'green.subtle'}
            color={stillOwed(order) ? 'orange.fg' : 'green.fg'}
            fontWeight="bold"
          >
            <Text>{t('due')}</Text>
            <Money amount={order.amountDue} />
          </HStack>
        )}
      </Stack>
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
      <HStack gap="3" mb="4">
        <Avatar.Root size="md" bg="gray.900" color={ACCENT}>
          <Avatar.Fallback name={order.customer.name} />
        </Avatar.Root>
        <Stack gap="0" minW="0">
          <Text fontWeight="bold" truncate>
            {can('customers.view') ? (
              <Link asChild>
                <NextLink href={href(`/customers/${order.customerId}`)}>
                  {order.customer.name}
                </NextLink>
              </Link>
            ) : (
              order.customer.name
            )}
          </Text>
          <Text fontSize="sm" color="fg.muted">
            {order.customer.phone}
          </Text>
        </Stack>
      </HStack>
      <DataList.Root size="sm">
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
          <Box key={n.id} bg="bg.subtle" rounded="xl" borderStartStartRadius="sm" px="4" py="3">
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
      <Stack gap="0" as="ol">
        {[...order.statusHistory].reverse().map((h, i, all) => (
          <Flex as="li" key={i} listStyleType="none" gap="3">
            <Stack align="center" gap="0" aria-hidden="true">
              <Box
                boxSize="3"
                mt="1"
                rounded="full"
                bg={i === 0 ? ACCENT : 'bg'}
                borderWidth="2px"
                borderColor={i === 0 ? ACCENT : 'border.emphasized'}
              />
              {i < all.length - 1 ? <Box w="2px" flex="1" bg="border.muted" my="1" /> : null}
            </Stack>
            <Box pb="4">
              <Text fontSize="sm">
                {h.from ? `${ts(h.from)} → ` : ''}
                <strong>{ts(h.to)}</strong>
              </Text>
              <Text fontSize="xs" color="fg.muted">
                {dateTime(h.at)} ·{' '}
                {h.by === 'SYSTEM' || h.by === 'BUYER' ? t(`by.${h.by}`) : t('by.STAFF')}
              </Text>
            </Box>
          </Flex>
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

function MoneyLine({
  label,
  amount,
  minus,
}: {
  label: ReactNode;
  amount: number;
  minus?: boolean;
}) {
  return (
    <HStack justify="space-between" gap="3">
      <Text color="fg.muted">{label}</Text>
      <Text>
        {minus ? '− ' : ''}
        <Money amount={amount} />
      </Text>
    </HStack>
  );
}
