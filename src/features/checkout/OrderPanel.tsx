'use client';

import { useApolloClient } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  Grid,
  Heading,
  HStack,
  Input,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import {
  ConfirmOrderPhoneDocument,
  ResendOrderCodeDocument,
  RetryOrderPaymentDocument,
  TrackOrderDocument,
  type PublicOrderFieldsFragment,
} from '@/graphql/generated/graphql';
import { formatTzs } from '@/lib/money';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { useErrorText } from '@/lib/use-error-text';
import { variantText } from '../cart/LineThumb';
import { OrderTotals } from '../cart/OrderTotals';
import { ErrorBox } from '../cart/ShopNotice';
import { CheckIcon } from '../shop/Icons';

export type PublicOrder = PublicOrderFieldsFragment;

/** How often the waiting screen asks the API whether the payment arrived. */
const POLL_MS = 4000;

type Stage = 'CODE' | 'PAYING' | 'EXPIRED' | 'CANCELLED' | 'DONE';

function stageOf(order: PublicOrder): Stage {
  if (order.status === 'EXPIRED') return 'EXPIRED';
  if (order.status === 'CANCELLED') return 'CANCELLED';
  if (order.status === 'PENDING' && order.phoneConfirmationRequired) return 'CODE';
  if (order.status === 'PENDING' && order.paymentMethod === 'ONLINE') return 'PAYING';
  return 'DONE';
}

/**
 * An order after checkout or from tracking: the SMS code step (pay on delivery), the payment wait
 * (pay online: the API is asked until it says paid, failed or expired, never the browser), or the
 * confirmation. The phone stays in memory only.
 */
export function OrderPanel({
  initial,
  phone,
  notice,
  codeJustSent = false,
}: {
  initial: PublicOrder;
  phone: string;
  /** From placeOrder: the SMS or the payment prompt did not go out. */
  notice?: 'CODE_NOT_SENT' | 'PAYMENT_NOT_STARTED' | null;
  /** An SMS code went out just now (checkout): a new one can be asked for after the wait. */
  codeJustSent?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations('shop.order');
  const client = useApolloClient();
  const errorText = useErrorText();
  const [order, setOrder] = useState(initial);
  const [error, setError] = useState<string | null>(
    notice ? t(notice === 'CODE_NOT_SENT' ? 'codeNotSent' : 'paymentNotStarted') : null,
  );
  const stage = stageOf(order);

  // Pay online: ask the API until the order is no longer waiting for the payment.
  useEffect(() => {
    if (stage !== 'PAYING') return;
    const timer = window.setInterval(() => {
      client
        .query({
          query: TrackOrderDocument,
          variables: { publicCode: order.publicCode, phone },
          fetchPolicy: 'no-cache',
        })
        .then(({ data }) => {
          if (data) setOrder(data.trackOrder);
        })
        .catch(() => undefined); // a missed answer: the next one will tell
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [client, stage, order.publicCode, phone]);

  const run = async (op: () => Promise<PublicOrder>) => {
    setError(null);
    try {
      setOrder(await op());
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    }
  };

  return (
    <Stack gap="8">
      <Stack align="center" textAlign="center" gap="3">
        <StageIcon stage={stage} />
        <Heading
          as="h1"
          fontSize={{ base: '2xl', md: '3xl' }}
          fontWeight="black"
          letterSpacing="-0.02em"
        >
          {t(`title.${stage}`)}
        </Heading>
        <Text color="fg.muted" maxW="md">
          {t(`lead.${stage}`, { name: order.customerName.split(' ')[0] ?? '' })}
        </Text>
        <Stack
          gap="0.5"
          align="center"
          px="6"
          py="3"
          rounded="2xl"
          bg="bg.subtle"
          borderWidth="1px"
          borderStyle="dashed"
        >
          <Text fontSize="xs" color="fg.muted" textTransform="uppercase" letterSpacing="widest">
            {t('code')}
          </Text>
          <Text fontSize="2xl" fontWeight="black" letterSpacing="0.12em" fontFamily="mono">
            {order.publicCode}
          </Text>
          <Text fontSize="xs" color="fg.muted">
            {t('keepCode')}
          </Text>
        </Stack>
      </Stack>

      {error ? <ErrorBox textAlign="center">{error}</ErrorBox> : null}

      {stage === 'CODE' ? (
        <CodeStep
          firstWait={codeJustSent ? RESEND_WAIT : 0}
          onConfirm={(code) =>
            run(async () => {
              const { data } = await client.mutate({
                mutation: ConfirmOrderPhoneDocument,
                variables: { publicCode: order.publicCode, code },
              });
              return data!.confirmOrderPhone;
            })
          }
          onResend={() =>
            run(async () => {
              const { data } = await client.mutate({
                mutation: ResendOrderCodeDocument,
                variables: { publicCode: order.publicCode, phone },
              });
              return data!.resendOrderCode;
            })
          }
        />
      ) : null}

      {stage === 'PAYING' ? (
        <Stack align="center" gap="4" p="6" rounded="3xl" bg="bg.subtle" textAlign="center">
          <HStack gap="3">
            <Spinner size="sm" />
            <Text fontWeight="semibold">{t('waiting')}</Text>
          </HStack>
          <Text fontSize="sm" color="fg.muted" maxW="sm">
            {t('waitingHint', { amount: formatTzs(order.total) })}
          </Text>
          {order.canRetryPayment ? (
            <Button
              variant="outline"
              rounded="full"
              onClick={() =>
                void run(async () => {
                  const { data } = await client.mutate({
                    mutation: RetryOrderPaymentDocument,
                    variables: { input: { publicCode: order.publicCode, phone } },
                  });
                  return data!.retryOrderPayment;
                })
              }
            >
              {t('retryPayment')}
            </Button>
          ) : null}
        </Stack>
      ) : null}

      {stage === 'EXPIRED' || stage === 'CANCELLED' ? (
        <HStack justify="center">
          <Button asChild rounded="full" h="12" px="8" fontWeight="bold">
            <NextLink href={shopHref(locale, '/products')}>{t('backToShop')}</NextLink>
          </Button>
        </HStack>
      ) : null}

      <OrderSummary order={order} />

      {stage === 'DONE' ? (
        <HStack justify="center">
          <Button asChild variant="outline" rounded="full" h="12" px="8">
            <NextLink href={shopHref(locale, '/products')}>{t('keepShopping')}</NextLink>
          </Button>
        </HStack>
      ) : null}
    </Stack>
  );
}

function StageIcon({ stage }: { stage: Stage }) {
  const done = stage === 'DONE';
  const bad = stage === 'EXPIRED' || stage === 'CANCELLED';
  return (
    <Box
      display="grid"
      placeItems="center"
      boxSize="16"
      rounded="full"
      fontSize="3xl"
      bg={done ? 'green.500' : bad ? 'gray.200' : 'accent.solid'}
      color={done ? 'white' : bad ? 'gray.700' : 'accent.contrast'}
    >
      {done ? <CheckIcon /> : bad ? '!' : <Spinner size="md" />}
    </Box>
  );
}

const RESEND_WAIT = 60;

function CodeStep({
  firstWait,
  onConfirm,
  onResend,
}: {
  /** Seconds before "send again" (0 when no code went out just now). */
  firstWait: number;
  onConfirm: (code: string) => Promise<boolean>;
  onResend: () => Promise<boolean>;
}) {
  const t = useTranslations('shop.order');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(firstWait);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  return (
    <Stack
      as="form"
      gap="4"
      p={{ base: '5', md: '6' }}
      rounded="3xl"
      bg="bg.subtle"
      maxW="md"
      mx="auto"
      w="full"
      onSubmit={(e) => {
        e.preventDefault();
        setBusy(true);
        void onConfirm(code).finally(() => setBusy(false));
      }}
    >
      <Text asChild fontWeight="bold" textAlign="center">
        <label htmlFor="order-code">{t('enterCode')}</label>
      </Text>
      <Input
        id="order-code"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        textAlign="center"
        fontSize="2xl"
        fontWeight="bold"
        letterSpacing="0.4em"
        h="14"
        rounded="2xl"
        bg="bg"
        autoFocus
      />
      <Button
        type="submit"
        rounded="full"
        h="12"
        fontWeight="bold"
        loading={busy}
        disabled={code.length !== 6}
      >
        {t('confirm')}
      </Button>
      <Button
        variant="plain"
        size="sm"
        textDecoration="underline"
        disabled={wait > 0}
        onClick={() => void onResend().then((ok) => ok && setWait(RESEND_WAIT))}
      >
        {wait > 0 ? t('resendIn', { seconds: wait }) : t('resend')}
      </Button>
    </Stack>
  );
}

function OrderSummary({ order }: { order: PublicOrder }) {
  const locale = useLocale();
  const t = useTranslations('shop.order');
  const te = useTranslations('enums');
  const d = order.delivery;
  const address = d.address
    ? [d.address.area, d.address.street, d.address.landmark].filter(Boolean).join(', ')
    : null;
  return (
    <Grid
      templateColumns={{ base: '1fr', md: '1fr 1fr' }}
      gap="6"
      p={{ base: '5', md: '8' }}
      rounded="3xl"
      borderWidth="1px"
    >
      <Stack gap="4">
        <Heading as="h2" fontSize="md" fontWeight="black">
          {t('items')}
        </Heading>
        {order.lines.map((l) => (
          <HStack key={l.sku} justify="space-between" align="start" gap="4" fontSize="sm">
            <Stack gap="0.5">
              <Text fontWeight="semibold">
                {l.quantity} × {pickText(l.productName, locale)}
              </Text>
              <Text color="fg.muted">{variantText(l.colourName, l.size, locale)}</Text>
            </Stack>
            <Text fontWeight="semibold" flexShrink={0}>
              {formatTzs(l.lineTotal)}
            </Text>
          </HStack>
        ))}
        <OrderTotals
          subtotal={order.subtotal}
          discount={order.discount}
          discountCode={order.discountCode}
          delivery={{ fee: order.deliveryFee, free: d.freeDeliveryApplied }}
          total={order.total}
        />
      </Stack>
      <Stack gap="5" fontSize="sm">
        <Stack gap="1.5">
          <Heading as="h2" fontSize="md" fontWeight="black">
            {t('status')}
          </Heading>
          <HStack gap="2" wrap="wrap">
            <Badge rounded="full" px="3" py="1">
              {te(`orderStatus.${order.status}`)}
            </Badge>
            <Badge
              rounded="full"
              px="3"
              py="1"
              colorPalette={order.paymentStatus === 'PAID' ? 'green' : 'gray'}
            >
              {te(`paymentStatus.${order.paymentStatus}`)}
            </Badge>
          </HStack>
        </Stack>
        <Stack gap="1">
          <Text fontWeight="bold">{t('payment')}</Text>
          <Text color="fg.muted">{te(`paymentMethod.${order.paymentMethod}`)}</Text>
        </Stack>
        <Stack gap="1">
          <Text fontWeight="bold">{d.method === 'PICKUP' ? t('pickup') : t('deliveryTo')}</Text>
          <Text color="fg.muted">
            {d.method === 'PICKUP'
              ? pickText(d.pickupAddress, locale)
              : [pickText(d.zoneName, locale), address].filter(Boolean).join(' · ')}
          </Text>
          {d.estimatedDays ? (
            <Text color="fg.muted">
              {t('arrives', { min: d.estimatedDays.min, max: d.estimatedDays.max })}
            </Text>
          ) : null}
        </Stack>
      </Stack>
    </Grid>
  );
}
