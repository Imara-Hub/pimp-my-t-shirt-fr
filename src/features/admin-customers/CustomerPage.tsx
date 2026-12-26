'use client';

import { useQuery } from '@apollo/client/react';
import { Avatar, Badge, Box, HStack, Link, SimpleGrid, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useTranslations } from 'next-intl';
import { EmptyText } from '@/components/admin/EmptyText';
import { FigureTile } from '@/components/admin/FigureTile';
import { PageLoading } from '@/components/admin/PageLoading';
import { Section } from '@/components/admin/Section';
import { OrdersTable } from '@/features/admin-orders/OrdersTable';
import { useAdminHref } from '@/features/admin-shell/AdminBase';
import { CustomerDocument } from '@/graphql/generated/graphql';
import { formatCount, useDateTime } from '@/lib/format';

/** One buyer: contact details and their newest 50 orders. */
export function CustomerPage({ id }: { id: string }) {
  const t = useTranslations('customers');
  const href = useAdminHref();
  const dateTime = useDateTime();
  const { data, error, refetch } = useQuery(CustomerDocument, { variables: { id } });
  const customer = data?.customer;
  const back = { href: href('/customers'), label: t('title') };
  if (!customer) {
    return (
      <PageLoading title={t('customer')} back={back} error={error} onRetry={() => void refetch()} />
    );
  }
  return (
    <Stack gap="6">
      <Box
        position="relative"
        overflow="hidden"
        rounded="2xl"
        p={{ base: '5', md: '6' }}
        color="white"
        bgGradient="to-br"
        gradientFrom="#1a1a1a"
        gradientTo="#0d0d0d"
        shadow="md"
      >
        <Box
          position="absolute"
          insetEnd="-16"
          top="-16"
          boxSize="56"
          rounded="full"
          bg="#ffc53d"
          opacity="0.12"
          aria-hidden="true"
        />
        <Stack gap="4" position="relative">
          <Link asChild fontSize="sm" color="whiteAlpha.700" w="fit-content">
            <NextLink href={back.href}>← {back.label}</NextLink>
          </Link>
          <HStack gap="4" align="center" wrap="wrap">
            <Avatar.Root size="2xl" bg="#ffc53d" color="gray.900">
              <Avatar.Fallback name={customer.name} />
            </Avatar.Root>
            <Stack gap="1" minW="0">
              <HStack gap="2" wrap="wrap">
                <Text
                  as="h1"
                  fontSize={{ base: '2xl', md: '3xl' }}
                  fontWeight="black"
                  lineHeight="1.1"
                >
                  {customer.name}
                </Text>
                {customer.orderCount > 1 ? (
                  <Badge colorPalette="yellow" variant="solid" rounded="full" px="2.5">
                    {t('returning')}
                  </Badge>
                ) : null}
              </HStack>
              <HStack gap="4" wrap="wrap" fontSize="sm" color="whiteAlpha.800">
                <Text fontFamily="mono">{customer.phone}</Text>
                {customer.email ? <Text>{customer.email}</Text> : null}
              </HStack>
            </Stack>
          </HStack>
        </Stack>
      </Box>
      <SimpleGrid columns={{ base: 1, sm: 3 }} gap="4">
        <FigureTile label={t('orders')} value={formatCount(customer.orderCount)} tone="accent" />
        <FigureTile label={t('firstOrder')} value={dateTime(customer.firstOrderAt)} />
        <FigureTile label={t('lastOrder')} value={dateTime(customer.lastOrderAt)} />
      </SimpleGrid>
      <Section title={t('orderHistory')}>
        {customer.orders.length === 0 ? (
          <EmptyText>{t('noOrders')}</EmptyText>
        ) : (
          <OrdersTable orders={customer.orders} showCustomer={false} />
        )}
      </Section>
    </Stack>
  );
}
