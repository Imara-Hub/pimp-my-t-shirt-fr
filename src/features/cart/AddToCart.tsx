'use client';

import { Box, Button, CloseButton, Drawer, HStack, Portal, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { formatTzs } from '@/lib/money';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { CartIcon, CheckIcon } from '../shop/Icons';
import { useCart, type CartQuote } from './CartProvider';
import { LineThumb, variantText } from './LineThumb';
import { QuantityStepper } from './QuantityStepper';
import { useCartErrorText } from './use-cart-error';

/**
 * Quantity and "Add to cart" for the chosen colour and size. The API checks stock and price; once
 * added, a panel shows the item as the cart now has it, with the way to the cart.
 */
export function AddToCart({
  variant,
  notAvailable = false,
}: {
  /** The chosen size in the chosen colour; null until the buyer has chosen one. */
  variant: { id: string; inStock: boolean } | null;
  /** The product cannot be bought now (the shop has it off sale): nothing can be added. */
  notAvailable?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations('shop.cart');
  const cart = useCart();
  const errorText = useCartErrorText();
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<{ quote: CartQuote; variantId: string } | null>(null);

  const add = async () => {
    if (!variant) return;
    setBusy(true);
    setError(null);
    try {
      const quote = await cart.add(variant.id, quantity);
      setAdded({ quote, variantId: variant.id });
      setQuantity(1);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const line = added?.quote.lines.find((l) => l.variantId === added.variantId) ?? null;
  const soldOut = variant !== null && !variant.inStock;
  const closed = !cart.ordersOpen;
  const blocked = closed || notAvailable || !variant || soldOut;

  return (
    <Stack gap="3">
      <HStack gap="3" align="stretch">
        <QuantityStepper
          value={quantity}
          onChange={setQuantity}
          disabled={blocked}
          label={t('quantity')}
        />
        <Button
          flex="1"
          h="12"
          rounded="full"
          fontWeight="bold"
          onClick={() => void add()}
          loading={busy}
          loadingText={t('adding')}
          disabled={blocked}
        >
          <CartIcon />
          {closed
            ? t('ordersSoon')
            : notAvailable
              ? t('notAvailable')
              : soldOut
                ? t('soldOut')
                : variant
                  ? t('add')
                  : t('chooseFirst')}
        </Button>
      </HStack>
      {error ? (
        <Text role="alert" fontSize="sm" color="fg.error">
          {error}
        </Text>
      ) : null}

      <Drawer.Root
        open={added !== null}
        onOpenChange={(e) => {
          if (!e.open) setAdded(null);
        }}
        placement={{ base: 'bottom', md: 'end' }}
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content roundedTop={{ base: '3xl', md: '0' }} maxW={{ md: 'md' }}>
              <Drawer.Header>
                <HStack gap="2">
                  <Box
                    display="grid"
                    placeItems="center"
                    boxSize="7"
                    rounded="full"
                    bg="green.500"
                    color="white"
                  >
                    <CheckIcon />
                  </Box>
                  <Drawer.Title>{t('added')}</Drawer.Title>
                </HStack>
              </Drawer.Header>
              <Drawer.Body>
                {line ? (
                  <HStack gap="4" align="start">
                    <LineThumb url={line.thumbnailUrl} px={96} boxSize="24" />
                    <Stack gap="1">
                      <Text fontWeight="semibold">{pickText(line.productName, locale)}</Text>
                      <Text fontSize="sm" color="fg.muted">
                        {variantText(line.colourName, line.size, locale)}
                      </Text>
                      <Text fontSize="sm">
                        {t('inCart', { count: line.quantity })} ·{' '}
                        <Text as="span" fontWeight="bold">
                          {formatTzs(line.lineTotal)}
                        </Text>
                      </Text>
                    </Stack>
                  </HStack>
                ) : null}
                {added ? (
                  <HStack
                    justify="space-between"
                    mt="6"
                    pt="4"
                    borderTopWidth="1px"
                    fontWeight="semibold"
                  >
                    <Text>{t('cartSubtotal', { count: added.quote.itemCount })}</Text>
                    <Text>{formatTzs(added.quote.subtotal)}</Text>
                  </HStack>
                ) : null}
              </Drawer.Body>
              <Drawer.Footer>
                <Stack w="full" gap="2">
                  <Button asChild rounded="full" h="12" fontWeight="bold">
                    <NextLink href={shopHref(locale, '/cart')}>{t('goToCart')}</NextLink>
                  </Button>
                  <Button variant="outline" rounded="full" h="12" onClick={() => setAdded(null)}>
                    {t('keepShopping')}
                  </Button>
                </Stack>
              </Drawer.Footer>
              <Drawer.CloseTrigger asChild>
                <CloseButton size="sm" aria-label={t('close')} />
              </Drawer.CloseTrigger>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </Stack>
  );
}
