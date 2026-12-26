'use client';

import { useQuery } from '@apollo/client/react';
import {
  Box,
  Button,
  Container,
  Grid,
  Heading,
  HStack,
  IconButton,
  Input,
  Link,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import {
  CartDeliveryOptionsDocument,
  type CartIssueFieldsFragment,
} from '@/graphql/generated/graphql';
import { formatTzs } from '@/lib/money';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { ArrowIcon } from '../shop/ArrowIcon';
import { CartIcon, LockIcon, TrashIcon } from '../shop/Icons';
import { useCart, type CartQuote } from './CartProvider';
import { ChoiceCard } from './ChoiceCard';
import { LineThumb, variantText } from './LineThumb';
import { OrderTotals } from './OrderTotals';
import { QuantityStepper } from './QuantityStepper';
import { ErrorBox, ShopPageTitle } from './ShopNotice';
import { useCartErrorText } from './use-cart-error';

type Line = CartQuote['lines'][number];

/** The cart: items, delivery choice, discount code and the API's totals. */
export function CartView() {
  const locale = useLocale();
  const t = useTranslations('shop.cart');
  const cart = useCart();
  const errorText = useCartErrorText();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const quote = cart.quote;

  /** Runs a cart change; its error shows at the top of the cart. */
  const act = async (key: string, op: () => Promise<unknown>) => {
    setBusy(key);
    setError(null);
    try {
      await op();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  if (!cart.loaded) {
    return (
      <Shell>
        <Stack gap="4">
          <Skeleton h="28" rounded="2xl" />
          <Skeleton h="28" rounded="2xl" />
        </Stack>
      </Shell>
    );
  }

  if (!quote || quote.lines.length === 0) {
    return (
      <Shell>
        <Stack
          align="center"
          textAlign="center"
          gap="3"
          py={{ base: '16', md: '24' }}
          rounded="3xl"
          bg="bg.subtle"
        >
          <Box
            display="grid"
            placeItems="center"
            boxSize="16"
            rounded="full"
            bg="bg"
            fontSize="2xl"
            shadow="sm"
          >
            <CartIcon />
          </Box>
          <Heading as="h2" fontSize="xl" fontWeight="black">
            {t('empty')}
          </Heading>
          <Text color="fg.muted">{t('emptyHint')}</Text>
          <Button asChild mt="3" rounded="full" h="12" px="8" fontWeight="bold">
            <NextLink href={shopHref(locale, '/products')}>
              {t('startShopping')}
              <ArrowIcon size={16} />
            </NextLink>
          </Button>
        </Stack>
      </Shell>
    );
  }

  const priceChanged = quote.issues.some((i) => i.code === 'PRICE_CHANGED');
  const discountIssue = quote.issues.find((i) => i.code === 'DISCOUNT_UNAVAILABLE') ?? null;
  const hasIssue = (code: string) => quote.issues.some((i) => i.code === code);
  const notReadyReason = quote.readyForCheckout
    ? null
    : hasIssue('ORDERS_CLOSED')
      ? t('ordersClosed')
      : hasIssue('NO_PAYMENT_METHOD')
        ? t('noPaymentMethod')
        : !quote.delivery
          ? t('needDelivery')
          : t('needFixes');

  return (
    <Shell count={quote.itemCount}>
      <Grid
        templateColumns={{ base: '1fr', lg: 'minmax(0, 1fr) 380px' }}
        gap={{ base: '8', lg: '12' }}
        alignItems="start"
      >
        <Stack gap="8">
          {error ? <ErrorBox>{error}</ErrorBox> : null}
          {priceChanged ? (
            <Stack
              direction={{ base: 'column', sm: 'row' }}
              justify="space-between"
              align={{ sm: 'center' }}
              gap="3"
              p="4"
              rounded="2xl"
              bg="orange.50"
              borderWidth="1px"
              borderColor="orange.200"
            >
              <Stack gap="0.5">
                <Text fontWeight="bold">{t('pricesChanged')}</Text>
                <Text fontSize="sm" color="fg.muted">
                  {t('pricesChangedHint')}
                </Text>
              </Stack>
              <Button
                rounded="full"
                size="sm"
                px="5"
                loading={busy === 'accept'}
                onClick={() => void act('accept', () => cart.acceptChanges())}
              >
                {t('acceptPrices')}
              </Button>
            </Stack>
          ) : null}

          <Stack gap="0" borderTopWidth="1px">
            {quote.lines.map((line) => (
              <CartLine
                key={line.variantId}
                line={line}
                busy={busy === line.variantId}
                onQuantity={(q) =>
                  void act(line.variantId, () => cart.setQuantity(line.variantId, q))
                }
                onRemove={() => void act(line.variantId, () => cart.remove(line.variantId))}
              />
            ))}
          </Stack>

          <DeliveryChoice
            quote={quote}
            busy={busy === 'delivery'}
            onChoose={(input) => void act('delivery', () => cart.setDelivery(input))}
          />
        </Stack>

        <Stack
          gap="5"
          p={{ base: '5', md: '6' }}
          rounded="3xl"
          bg="bg.subtle"
          position={{ lg: 'sticky' }}
          top={{ lg: '24' }}
        >
          <Heading as="h2" fontSize="lg" fontWeight="black">
            {t('summary')}
          </Heading>
          <DiscountBox
            code={quote.discountCode ?? null}
            issue={discountIssue}
            busy={busy === 'discount'}
            onApply={async (code) => {
              setBusy('discount');
              try {
                await cart.setDiscount(code);
                return null;
              } catch (e) {
                return errorText(e);
              } finally {
                setBusy(null);
              }
            }}
          />
          <OrderTotals
            subtotal={quote.subtotal}
            discount={quote.discount}
            discountCode={quote.discountCode}
            delivery={
              quote.delivery
                ? { fee: quote.delivery.fee, free: quote.delivery.freeDeliveryApplied }
                : null
            }
            total={quote.total}
          />
          <Stack gap="2">
            {quote.readyForCheckout ? (
              <Button asChild rounded="full" h="12" fontWeight="bold">
                <NextLink href={shopHref(locale, '/checkout')}>
                  {t('checkout')}
                  <ArrowIcon size={16} />
                </NextLink>
              </Button>
            ) : (
              <Button rounded="full" h="12" fontWeight="bold" disabled>
                {t('checkout')}
              </Button>
            )}
            {notReadyReason ? (
              <Text fontSize="sm" color="fg.muted" textAlign="center">
                {notReadyReason}
              </Text>
            ) : null}
            <HStack justify="center" gap="1.5" fontSize="xs" color="fg.muted">
              <LockIcon />
              <Text>{t('secure')}</Text>
            </HStack>
          </Stack>
        </Stack>
      </Grid>
    </Shell>
  );
}

function Shell({ children, count }: { children: ReactNode; count?: number }) {
  const t = useTranslations('shop.cart');
  return (
    <Container maxW="7xl" px={{ base: '4', md: '6' }} py={{ base: '6', md: '10' }}>
      <HStack align="baseline" gap="3" mb={{ base: '6', md: '8' }}>
        <ShopPageTitle>{t('title')}</ShopPageTitle>
        {count ? (
          <Text color="fg.muted" fontWeight="medium">
            {t('items', { count })}
          </Text>
        ) : null}
      </HStack>
      {children}
    </Container>
  );
}

function CartLine({
  line,
  busy,
  onQuantity,
  onRemove,
}: {
  line: Line;
  busy: boolean;
  onQuantity: (q: number) => void;
  onRemove: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations('shop.cart');
  const name = pickText(line.productName, locale);
  const href = line.productSlug ? shopHref(locale, `/products/${line.productSlug}`) : null;
  const unavailable = line.unitPrice === null || line.unitPrice === undefined;
  return (
    <Grid
      templateColumns={{ base: '88px 1fr', md: '112px 1fr auto' }}
      gap={{ base: '4', md: '6' }}
      py="5"
      borderBottomWidth="1px"
      opacity={busy ? 0.6 : 1}
      transition="opacity 0.2s"
    >
      <LineThumb
        url={line.thumbnailUrl}
        px={112}
        boxSize={{ base: '22', md: '28' }}
        rounded="2xl"
        gridRow={{ base: 'span 2', md: 'auto' }}
      />
      <Stack gap="1.5" minW="0">
        {href ? (
          <Link asChild fontWeight="bold" fontSize={{ base: 'sm', md: 'md' }} lineClamp={2}>
            <NextLink href={href}>{name}</NextLink>
          </Link>
        ) : (
          <Text fontWeight="bold">{name}</Text>
        )}
        <HStack gap="2" fontSize="sm" color="fg.muted" wrap="wrap">
          {line.colourHex ? (
            <Box
              boxSize="3"
              rounded="full"
              borderWidth="1px"
              borderColor="blackAlpha.300"
              style={{ background: line.colourHex }}
            />
          ) : null}
          <Text>
            {variantText(line.colourName, line.size, locale, (size) => t('size', { size }))}
          </Text>
        </HStack>
        {!unavailable ? (
          <Text fontSize="sm">
            {line.unitPrice !== line.seenUnitPrice ? (
              <Text as="span" color="fg.muted" textDecoration="line-through" me="2">
                {formatTzs(line.seenUnitPrice)}
              </Text>
            ) : null}
            {t('each', { price: formatTzs(line.unitPrice!) })}
          </Text>
        ) : null}
        {line.issues.map((issue) => (
          <IssueText key={issue.code} issue={issue} />
        ))}
      </Stack>
      <Stack
        gridColumn={{ base: '2', md: 'auto' }}
        direction={{ base: 'row', md: 'column' }}
        align={{ base: 'center', md: 'end' }}
        justify="space-between"
        gap="3"
      >
        <Text fontWeight="black" order={{ base: 2, md: 0 }}>
          {unavailable ? '—' : formatTzs(line.lineTotal)}
        </Text>
        <HStack gap="1">
          {!unavailable ? (
            <QuantityStepper
              value={line.quantity}
              onChange={onQuantity}
              disabled={busy}
              label={t('quantityOf', { name })}
            />
          ) : null}
          <IconButton
            variant="ghost"
            rounded="full"
            size="sm"
            aria-label={t('remove', { name })}
            onClick={onRemove}
            disabled={busy}
          >
            <TrashIcon />
          </IconButton>
        </HStack>
      </Stack>
    </Grid>
  );
}

function IssueText({ issue }: { issue: CartIssueFieldsFragment }) {
  const t = useTranslations('shop.cart.issue');
  const text =
    issue.code === 'NOT_ENOUGH_STOCK' || issue.code === 'LIVE_SOLD_OUT'
      ? issue.quantityLeft
        ? t('onlyLeft', { count: issue.quantityLeft })
        : t('OUT_OF_STOCK')
      : t(issue.code);
  return (
    <Text
      fontSize="sm"
      fontWeight="medium"
      color={issue.code === 'PRICE_CHANGED' ? 'orange.600' : 'fg.error'}
    >
      {text}
    </Text>
  );
}

function DeliveryChoice({
  quote,
  busy,
  onChoose,
}: {
  quote: CartQuote;
  busy: boolean;
  onChoose: (input: { method: 'PICKUP' | 'DELIVERY'; zoneId?: string }) => void;
}) {
  const locale = useLocale();
  const t = useTranslations('shop.cart');
  const { data, error } = useQuery(CartDeliveryOptionsDocument, {
    fetchPolicy: 'cache-and-network',
  });
  const options = data?.deliveryOptions;
  const chosen = quote.delivery;
  const days = (d: { min: number; max: number }) =>
    d.min === d.max ? t('days', { count: d.max }) : t('daysRange', { min: d.min, max: d.max });

  return (
    <Stack as="section" gap="4" aria-labelledby="cart-delivery">
      <Stack gap="1">
        <Heading id="cart-delivery" as="h2" fontSize="lg" fontWeight="black">
          {t('deliveryTitle')}
        </Heading>
        {options?.freeDeliveryMinAmount ? (
          <Text fontSize="sm" color="fg.muted">
            {t('freeFrom', { amount: formatTzs(options.freeDeliveryMinAmount) })}
          </Text>
        ) : null}
      </Stack>
      {error ? (
        <Text role="alert" fontSize="sm" color="fg.error">
          {t('deliveryLoadFailed')}
        </Text>
      ) : null}
      {!options ? (
        <Skeleton h="20" rounded="2xl" />
      ) : (
        <Stack gap="2.5" opacity={busy ? 0.6 : 1} aria-busy={busy}>
          {options.pickup.enabled ? (
            <ChoiceCard
              name="delivery"
              value="PICKUP"
              checked={chosen?.method === 'PICKUP'}
              disabled={busy}
              onChange={() => onChoose({ method: 'PICKUP' })}
            >
              <HStack justify="space-between" align="start" gap="3">
                <Stack gap="0.5">
                  <Text fontWeight="bold">{t('pickup')}</Text>
                  {options.pickup.address ? (
                    <Text fontSize="sm" color="fg.muted">
                      {pickText(options.pickup.address, locale)}
                    </Text>
                  ) : null}
                </Stack>
                <Text fontWeight="bold" color="green.600" flexShrink={0}>
                  {t('free')}
                </Text>
              </HStack>
            </ChoiceCard>
          ) : null}
          {options.zones.map((zone) => {
            const isChosen = chosen?.method === 'DELIVERY' && chosen.zoneId === zone.id;
            return (
              <ChoiceCard
                key={zone.id}
                name="delivery"
                value={zone.id}
                checked={isChosen}
                disabled={busy}
                onChange={() => onChoose({ method: 'DELIVERY', zoneId: zone.id })}
              >
                <HStack justify="space-between" align="start" gap="3">
                  <Stack gap="0.5">
                    <Text fontWeight="bold">{pickText(zone.name, locale)}</Text>
                    <Text fontSize="sm" color="fg.muted">
                      {[pickText(zone.description, locale), days(zone.estimatedDays)]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                  </Stack>
                  <Stack gap="0" align="end" flexShrink={0}>
                    {isChosen && chosen.freeDeliveryApplied ? (
                      <>
                        <Text fontWeight="bold" color="green.600">
                          {t('free')}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" textDecoration="line-through">
                          {formatTzs(chosen.standardFee)}
                        </Text>
                      </>
                    ) : (
                      <Text fontWeight="bold">{formatTzs(zone.fee)}</Text>
                    )}
                  </Stack>
                </HStack>
              </ChoiceCard>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}

function DiscountBox({
  code,
  issue,
  busy,
  onApply,
}: {
  code: string | null;
  issue: CartIssueFieldsFragment | null;
  busy: boolean;
  /** The error text, or null when the API took it. */
  onApply: (code: string | null) => Promise<string | null>;
}) {
  const t = useTranslations('shop.cart');
  const tr = useTranslations('shop.cart.discountRefusal');
  const [value, setValue] = useState('');
  const [refused, setRefused] = useState<string | null>(null);

  if (code) {
    return (
      <Stack gap="1.5">
        <HStack
          justify="space-between"
          px="4"
          h="11"
          rounded="full"
          bg="bg"
          borderWidth="1px"
          borderStyle="dashed"
          borderColor={issue ? 'red.300' : 'green.400'}
        >
          <Text fontSize="sm" fontWeight="bold" letterSpacing="wider">
            {code}
          </Text>
          <Button
            variant="plain"
            size="xs"
            textDecoration="underline"
            loading={busy}
            onClick={() => void onApply(null).then(setRefused)}
          >
            {t('removeCode')}
          </Button>
        </HStack>
        {issue ? (
          <Text fontSize="sm" color="fg.error" role="alert">
            {issue.discountRefusal ? tr(issue.discountRefusal) : t('codeUnavailable')}
          </Text>
        ) : null}
      </Stack>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        void onApply(value.trim()).then((err) => {
          setRefused(err);
          if (!err) setValue('');
        });
      }}
    >
      <HStack gap="2">
        <Input
          aria-label={t('codeLabel')}
          placeholder={t('codePlaceholder')}
          value={value}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
          rounded="full"
          bg="bg"
          h="11"
          autoComplete="off"
          autoCapitalize="characters"
        />
        <Button
          type="submit"
          variant="outline"
          rounded="full"
          h="11"
          px="5"
          bg="bg"
          loading={busy}
          disabled={!value.trim()}
        >
          {t('applyCode')}
        </Button>
      </HStack>
      {refused ? (
        <Text role="alert" fontSize="sm" color="fg.error" mt="2">
          {refused}
        </Text>
      ) : null}
    </form>
  );
}
