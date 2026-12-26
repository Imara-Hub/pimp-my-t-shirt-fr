'use client';

import { useApolloClient } from '@apollo/client/react';
import { apiLanguage } from '@/i18n/locales';
import {
  Box,
  Button,
  Container,
  Field,
  Grid,
  Heading,
  HStack,
  Input,
  Skeleton,
  Stack,
  Text,
  Textarea,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState, type ReactNode } from 'react';
import { PlaceOrderDocument, type PaymentMethod } from '@/graphql/generated/graphql';
import { ApiError, toApiError } from '@/lib/errors';
import { formatTzs } from '@/lib/money';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { useErrorText } from '@/lib/use-error-text';
import { useCart } from '../cart/CartProvider';
import { ChoiceCard } from '../cart/ChoiceCard';
import { LineThumb, variantText } from '../cart/LineThumb';
import { OrderTotals } from '../cart/OrderTotals';
import { ErrorBox, ShopPageTitle } from '../cart/ShopNotice';
import { LockIcon } from '../shop/Icons';
import { OrderPanel, type PublicOrder } from './OrderPanel';
import { CheckoutAttempt } from './request-id';

interface Form {
  name: string;
  phone: string;
  email: string;
  area: string;
  street: string;
  landmark: string;
  notes: string;
  paymentPhone: string;
}

const EMPTY: Form = {
  name: '',
  phone: '',
  email: '',
  area: '',
  street: '',
  landmark: '',
  notes: '',
  paymentPhone: '',
};

/** API field names (BAD_USER_INPUT `details.fields`) to the form's fields. */
const FIELD_OF: Record<string, keyof Form> = {
  'customer.name': 'name',
  'customer.phone': 'phone',
  'customer.email': 'email',
  'address.area': 'area',
  'address.street': 'street',
  'address.landmark': 'landmark',
  'address.notes': 'notes',
  paymentPhone: 'paymentPhone',
};

function fieldErrors(error: unknown): Partial<Record<keyof Form, true>> {
  const err = toApiError(error);
  if (!(err instanceof ApiError) || err.code !== 'BAD_USER_INPUT') return {};
  const out: Partial<Record<keyof Form, true>> = {};
  for (const name of Object.keys(err.fields)) {
    const key = Object.entries(FIELD_OF).find(
      ([api]) => name === api || name.endsWith(`.${api}`),
    )?.[1];
    if (key) out[key] = true;
  }
  return out;
}

/** The codes after which the buyer must look at the cart again. */
const BACK_TO_CART = new Set([
  'PRICE_CHANGED',
  'CART_NOT_READY',
  'NOT_FOUND',
  'OUT_OF_STOCK',
  'NOT_ENOUGH_STOCK',
]);

/**
 * Checkout: buyer, address (delivery only) and payment method from the quote, then placeOrder with
 * the quote's total and one request id per attempt. Afterwards the order panel takes over (SMS
 * code or payment wait).
 */
export function CheckoutView() {
  const locale = useLocale();
  const t = useTranslations('shop.checkout');
  const client = useApolloClient();
  const cart = useCart();
  const errorText = useErrorText();
  const attempt = useRef(new CheckoutAttempt());
  const [form, setForm] = useState<Form>(EMPTY);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [otherPayer, setOtherPayer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; toCart: boolean } | null>(null);
  const [invalid, setInvalid] = useState<Partial<Record<keyof Form, true>>>({});
  const [placed, setPlaced] = useState<{
    order: PublicOrder;
    phone: string;
    notice: 'CODE_NOT_SENT' | 'PAYMENT_NOT_STARTED' | null;
    codeJustSent: boolean;
  } | null>(null);

  if (placed) {
    return (
      <Container maxW="4xl" px={{ base: '4', md: '6' }} py={{ base: '8', md: '12' }}>
        <OrderPanel
          initial={placed.order}
          phone={placed.phone}
          notice={placed.notice}
          codeJustSent={placed.codeJustSent}
        />
      </Container>
    );
  }

  const quote = cart.quote;
  if (!cart.loaded) {
    return (
      <Page>
        <Skeleton h="96" rounded="3xl" />
      </Page>
    );
  }
  if (!quote || quote.lines.length === 0 || !quote.readyForCheckout || !quote.delivery) {
    return (
      <Page>
        <Stack align="center" textAlign="center" gap="3" py="16" rounded="3xl" bg="bg.subtle">
          <Text fontWeight="bold" fontSize="lg">
            {quote && quote.issues.some((i) => i.code === 'ORDERS_CLOSED')
              ? t('ordersClosed')
              : quote && quote.lines.length > 0
                ? t('cartNotReady')
                : t('cartEmpty')}
          </Text>
          <Button asChild rounded="full" h="12" px="8" fontWeight="bold">
            <NextLink href={shopHref(locale, '/cart')}>{t('backToCart')}</NextLink>
          </Button>
        </Stack>
      </Page>
    );
  }

  const delivery = quote.delivery;
  const isDelivery = delivery.method === 'DELIVERY';
  const methods = quote.paymentMethods;
  const chosen = method && methods.includes(method) ? method : (methods[0] ?? null);
  const set = (key: keyof Form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setInvalid((i) => ({ ...i, [key]: undefined }));
  };

  const submit = async () => {
    const token = cart.token();
    if (!token || !chosen) return;
    setBusy(true);
    setError(null);
    setInvalid({});
    const opt = (v: string) => (v.trim() ? v.trim() : undefined);
    try {
      const { data } = await client.mutate({
        mutation: PlaceOrderDocument,
        variables: {
          input: {
            cartToken: token,
            clientRequestId: attempt.current.current(),
            expectedTotal: quote.total,
            paymentMethod: chosen,
            language: apiLanguage(locale),
            customer: { name: form.name.trim(), phone: form.phone.trim(), email: opt(form.email) },
            address: isDelivery
              ? {
                  area: form.area.trim(),
                  street: opt(form.street),
                  landmark: opt(form.landmark),
                  notes: opt(form.notes),
                }
              : undefined,
            paymentPhone: chosen === 'ONLINE' && otherPayer ? opt(form.paymentPhone) : undefined,
          },
        },
      });
      const result = data!.placeOrder;
      // The API deleted the cart with the order.
      cart.forget();
      setPlaced({
        order: result.order,
        phone: form.phone.trim(),
        codeJustSent: result.codeSent,
        notice:
          result.order.phoneConfirmationRequired && !result.codeSent
            ? 'CODE_NOT_SENT'
            : chosen === 'ONLINE' && !result.paymentStarted
              ? 'PAYMENT_NOT_STARTED'
              : null,
      });
      window.scrollTo({ top: 0 });
    } catch (e) {
      const err = toApiError(e);
      // A refusal means no order was made: the next submit is a new attempt. A lost answer, a server
      // error or "still being placed" keeps the same id, so trying again cannot make a second order
      // (and returns the order if the first request made it).
      attempt.current.failed(err.code);
      const toCart = BACK_TO_CART.has(err.code);
      if (toCart) void cart.refresh().catch(() => undefined);
      setInvalid(fieldErrors(e));
      // The shop's stock system did not answer: nothing was held or ordered, the cart stays as it
      // is, and the buyer can simply send the same order again in a minute.
      const text = err.code === 'POS_UNAVAILABLE' ? t('posUnavailable') : errorText(e);
      setError({ text, toCart });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <Grid
        as="form"
        templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) 400px' }}
        gap={{ base: '8', lg: '12' }}
        alignItems="start"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void submit();
        }}
      >
        <Stack gap="10">
          <Section title={t('you')} step={1}>
            <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap="4">
              <TextField
                label={t('name')}
                value={form.name}
                onChange={set('name')}
                invalid={invalid.name}
                required
                autoComplete="name"
              />
              <TextField
                label={t('phone')}
                hint={t('phoneHint')}
                value={form.phone}
                onChange={set('phone')}
                invalid={invalid.phone}
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="0712 345 678"
              />
              <Box gridColumn={{ md: 'span 2' }}>
                <TextField
                  label={t('email')}
                  hint={t('emailHint')}
                  value={form.email}
                  onChange={set('email')}
                  invalid={invalid.email}
                  type="email"
                  autoComplete="email"
                />
              </Box>
            </Grid>
          </Section>

          {isDelivery ? (
            <Section title={t('address')} step={2}>
              <Grid templateColumns={{ base: '1fr', md: '1fr 1fr' }} gap="4">
                <TextField
                  label={t('area')}
                  hint={t('areaHint')}
                  value={form.area}
                  onChange={set('area')}
                  invalid={invalid.area}
                  required
                  autoComplete="address-level2"
                />
                <TextField
                  label={t('street')}
                  value={form.street}
                  onChange={set('street')}
                  invalid={invalid.street}
                  autoComplete="address-line1"
                />
                <Box gridColumn={{ md: 'span 2' }}>
                  <TextField
                    label={t('landmark')}
                    hint={t('landmarkHint')}
                    value={form.landmark}
                    onChange={set('landmark')}
                    invalid={invalid.landmark}
                  />
                </Box>
                <Box gridColumn={{ md: 'span 2' }}>
                  <Field.Root invalid={invalid.notes}>
                    <Field.Label>{t('notes')}</Field.Label>
                    <Textarea value={form.notes} onChange={set('notes')} rounded="xl" rows={2} />
                  </Field.Root>
                </Box>
              </Grid>
            </Section>
          ) : null}

          <Section title={t('payment')} step={isDelivery ? 3 : 2}>
            <Stack gap="2.5">
              {(['ONLINE', 'PAY_ON_DELIVERY'] as const).map((m) => {
                const offered = methods.includes(m);
                return (
                  <ChoiceCard
                    key={m}
                    name="payment"
                    value={m}
                    checked={chosen === m}
                    disabled={!offered}
                    onChange={() => setMethod(m)}
                  >
                    <Text fontWeight="bold">
                      {m === 'ONLINE'
                        ? t('payOnline')
                        : isDelivery
                          ? t('payOnDelivery')
                          : t('payAtPickup')}
                    </Text>
                    <Text fontSize="sm" color="fg.muted">
                      {!offered && m === 'PAY_ON_DELIVERY' && delivery.payOnDeliveryBlock
                        ? t(`podBlock.${delivery.payOnDeliveryBlock}`)
                        : m === 'ONLINE'
                          ? t('payOnlineHint')
                          : t('payOnDeliveryHint')}
                    </Text>
                  </ChoiceCard>
                );
              })}
            </Stack>
            {chosen === 'ONLINE' ? (
              <Stack gap="3" mt="4">
                <HStack as="label" gap="2" fontSize="sm" cursor="pointer">
                  <input
                    type="checkbox"
                    checked={otherPayer}
                    onChange={(e) => setOtherPayer(e.target.checked)}
                    style={{ width: '1rem', height: '1rem', accentColor: '#1d4ed8' }}
                  />
                  {t('otherPayer')}
                </HStack>
                {otherPayer ? (
                  <TextField
                    label={t('paymentPhone')}
                    value={form.paymentPhone}
                    onChange={set('paymentPhone')}
                    invalid={invalid.paymentPhone}
                    required
                    type="tel"
                    inputMode="tel"
                    placeholder="0712 345 678"
                  />
                ) : null}
              </Stack>
            ) : null}
          </Section>
        </Stack>

        <Stack
          gap="5"
          p={{ base: '5', md: '6' }}
          rounded="3xl"
          bg="bg.subtle"
          position={{ lg: 'sticky' }}
          top={{ lg: '24' }}
        >
          <HStack justify="space-between">
            <Heading as="h2" fontSize="lg" fontWeight="black">
              {t('yourOrder')}
            </Heading>
            <Button asChild variant="plain" size="sm" textDecoration="underline">
              <NextLink href={shopHref(locale, '/cart')}>{t('edit')}</NextLink>
            </Button>
          </HStack>
          <Stack gap="3">
            {quote.lines.map((l) => (
              <HStack key={l.variantId} gap="3" align="start" fontSize="sm">
                <LineThumb url={l.thumbnailUrl} px={56} boxSize="14" />
                <Stack gap="0" flex="1" minW="0">
                  <Text fontWeight="semibold" lineClamp={1}>
                    {pickText(l.productName, locale)}
                  </Text>
                  <Text color="fg.muted">
                    {`${variantText(l.colourName, l.size, locale)} · × ${l.quantity}`}
                  </Text>
                </Stack>
                <Text fontWeight="semibold">{formatTzs(l.lineTotal)}</Text>
              </HStack>
            ))}
          </Stack>
          <OrderTotals
            subtotal={quote.subtotal}
            discount={quote.discount}
            discountCode={quote.discountCode}
            delivery={{ fee: delivery.fee, free: delivery.freeDeliveryApplied }}
            total={quote.total}
          />
          {error ? (
            <ErrorBox display="flex" flexDirection="column" gap="2" p="3">
              <Text>{error.text}</Text>
              {error.toCart ? (
                <Button
                  asChild
                  size="xs"
                  variant="outline"
                  rounded="full"
                  alignSelf="start"
                  bg="white"
                >
                  <NextLink href={shopHref(locale, '/cart')}>{t('backToCart')}</NextLink>
                </Button>
              ) : null}
            </ErrorBox>
          ) : null}
          <Button
            type="submit"
            rounded="full"
            h="12"
            fontWeight="bold"
            loading={busy}
            loadingText={t('placing')}
            disabled={!chosen}
          >
            {chosen === 'ONLINE'
              ? t('placeAndPay', { amount: formatTzs(quote.total) })
              : t('place')}
          </Button>
          <HStack justify="center" gap="1.5" fontSize="xs" color="fg.muted" textAlign="center">
            <LockIcon />
            <Text>{t('holdNote')}</Text>
          </HStack>
        </Stack>
      </Grid>
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  const t = useTranslations('shop.checkout');
  return (
    <Container maxW="7xl" px={{ base: '4', md: '6' }} py={{ base: '6', md: '10' }}>
      <ShopPageTitle mb={{ base: '6', md: '8' }}>{t('title')}</ShopPageTitle>
      {children}
    </Container>
  );
}

function Section({ title, step, children }: { title: string; step: number; children: ReactNode }) {
  return (
    <Stack as="section" gap="5">
      <HStack gap="3">
        <Box
          display="grid"
          placeItems="center"
          boxSize="8"
          rounded="full"
          bg="brand.solid"
          color="brand.contrast"
          fontSize="sm"
          fontWeight="bold"
          aria-hidden="true"
        >
          {step}
        </Box>
        <Heading as="h2" fontSize="xl" fontWeight="black">
          {title}
        </Heading>
      </HStack>
      {children}
    </Stack>
  );
}

function TextField({
  label,
  hint,
  invalid,
  required,
  ...input
}: {
  label: string;
  hint?: string;
  invalid?: boolean;
  required?: boolean;
  value: string;
  onChange: (e: { target: { value: string } }) => void;
  type?: string;
  inputMode?: 'tel' | 'email' | 'text';
  autoComplete?: string;
  placeholder?: string;
}) {
  const t = useTranslations('shop.checkout');
  return (
    <Field.Root invalid={invalid} required={required}>
      <Field.Label>
        {label}
        <Field.RequiredIndicator />
      </Field.Label>
      <Input {...input} required={required} rounded="xl" h="12" bg="bg" />
      {invalid ? (
        <Field.ErrorText>{t('checkField')}</Field.ErrorText>
      ) : hint ? (
        <Field.HelperText>{hint}</Field.HelperText>
      ) : null}
    </Field.Root>
  );
}
