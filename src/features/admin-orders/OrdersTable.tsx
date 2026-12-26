'use client';

import {
  Avatar,
  Box,
  HStack,
  Link,
  LinkBox,
  LinkOverlay,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { Money } from '@/components/admin/Money';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import type { OrderListFieldsFragment } from '@/graphql/generated/graphql';
import { stillOwed } from './order-rules';
import { useDateTime } from '@/lib/format';
import { OrderStatusBadge, PaymentStatusBadge } from './StatusBadges';

/**
 * Orders: a table on wider screens, cards on phones. Number (link), date, buyer, status,
 * payment, total and what is still due.
 */
export function OrdersTable({
  orders,
  showCustomer = true,
}: {
  orders: readonly OrderListFieldsFragment[];
  showCustomer?: boolean;
}) {
  const t = useTranslations('orders');
  const tc = useTranslations('enums.orderChannel');
  const tm = useTranslations('enums.paymentMethod');
  const href = useAdminHref();
  const dateTime = useDateTime();
  const head = {
    fontSize: '2xs',
    fontWeight: 'bold',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'fg.muted',
    py: '3',
  } as const;

  return (
    <>
      <Table.ScrollArea
        borderWidth="1px"
        borderColor="border.muted"
        rounded="2xl"
        bg="bg"
        shadow="xs"
        hideBelow="md"
      >
        <Table.Root size="md" interactive>
          <Table.Header bg="bg.subtle">
            <Table.Row>
              <Table.ColumnHeader {...head} ps="5">
                {t('number')}
              </Table.ColumnHeader>
              {showCustomer ? (
                <Table.ColumnHeader {...head}>{t('customer')}</Table.ColumnHeader>
              ) : null}
              <Table.ColumnHeader {...head}>{t('status')}</Table.ColumnHeader>
              <Table.ColumnHeader {...head}>{t('payment')}</Table.ColumnHeader>
              <Table.ColumnHeader {...head} textAlign="end">
                {t('total')}
              </Table.ColumnHeader>
              <Table.ColumnHeader {...head} textAlign="end" pe="5">
                {t('due')}
              </Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {orders.map((o) => (
              <Table.Row key={o.id}>
                <Table.Cell ps="5">
                  <Stack gap="0.5">
                    <HStack gap="2">
                      <Link asChild fontWeight="bold">
                        <NextLink href={href(`/orders/${o.id}`)}>{o.number}</NextLink>
                      </Link>
                      {o.channel === 'TIKTOK_LIVE' ? <LiveTag label={tc(o.channel)} /> : null}
                    </HStack>
                    <Text fontSize="xs" color="fg.muted" whiteSpace="nowrap">
                      {dateTime(o.createdAt)} · {t(`method.${o.delivery.method}`)}
                    </Text>
                  </Stack>
                </Table.Cell>
                {showCustomer ? (
                  <Table.Cell>
                    <HStack gap="3">
                      <Avatar.Root size="xs" bg="gray.900" color="#ffc53d">
                        <Avatar.Fallback name={o.customer.name} />
                      </Avatar.Root>
                      <Stack gap="0" minW="0">
                        <Text fontSize="sm" fontWeight="medium" truncate>
                          {o.customer.name}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
                          {o.customer.phone}
                        </Text>
                      </Stack>
                    </HStack>
                  </Table.Cell>
                ) : null}
                <Table.Cell>
                  <OrderStatusBadge status={o.status} />
                </Table.Cell>
                <Table.Cell>
                  <Stack gap="1" align="start">
                    <PaymentStatusBadge status={o.paymentStatus} />
                    <Text fontSize="xs" color="fg.muted">
                      {tm(o.paymentMethod)}
                    </Text>
                  </Stack>
                </Table.Cell>
                <Table.Cell textAlign="end" fontWeight="semibold">
                  <Money amount={o.total} />
                </Table.Cell>
                <Table.Cell textAlign="end" pe="5">
                  {stillOwed(o) ? (
                    <Text as="span" color="orange.fg" fontWeight="semibold">
                      <Money amount={o.amountDue} />
                    </Text>
                  ) : (
                    <Text as="span" color="fg.subtle">
                      —
                    </Text>
                  )}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>

      <Stack gap="3" hideFrom="md">
        {orders.map((o) => (
          <LinkBox
            key={o.id}
            bg="bg"
            rounded="2xl"
            borderWidth="1px"
            borderColor="border.muted"
            shadow="xs"
            p="4"
          >
            <HStack justify="space-between" align="start" gap="3">
              <Stack gap="0.5" minW="0">
                <HStack gap="2">
                  <LinkOverlay asChild fontWeight="bold">
                    <NextLink href={href(`/orders/${o.id}`)}>{o.number}</NextLink>
                  </LinkOverlay>
                  {o.channel === 'TIKTOK_LIVE' ? <LiveTag label={tc(o.channel)} /> : null}
                </HStack>
                <Text fontSize="xs" color="fg.muted">
                  {dateTime(o.createdAt)}
                </Text>
              </Stack>
              <Text fontWeight="bold" flexShrink={0}>
                <Money amount={o.total} />
              </Text>
            </HStack>
            {showCustomer ? (
              <Text fontSize="sm" mt="2" truncate>
                {o.customer.name} ·{' '}
                <Box as="span" color="fg.muted">
                  {o.customer.phone}
                </Box>
              </Text>
            ) : null}
            <HStack gap="2" mt="3" wrap="wrap">
              <OrderStatusBadge status={o.status} />
              <PaymentStatusBadge status={o.paymentStatus} />
              <Text fontSize="xs" color="fg.muted">
                {t(`method.${o.delivery.method}`)}
              </Text>
              {stillOwed(o) ? (
                <Text fontSize="xs" color="orange.fg" fontWeight="semibold" ms="auto">
                  {t('due')}: <Money amount={o.amountDue} />
                </Text>
              ) : null}
            </HStack>
          </LinkBox>
        ))}
      </Stack>
    </>
  );
}

function LiveTag({ label }: { label: string }) {
  return (
    <Box
      as="span"
      px="1.5"
      py="0.5"
      rounded="md"
      bg="red.subtle"
      color="red.fg"
      fontSize="2xs"
      fontWeight="bold"
      textTransform="uppercase"
      letterSpacing="0.06em"
      whiteSpace="nowrap"
    >
      {label}
    </Box>
  );
}
