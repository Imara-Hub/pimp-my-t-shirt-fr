'use client';

import { Box, Grid, Heading, HStack, Link, Stack, Text, VisuallyHidden } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import type { ShirtSize } from '@/graphql/generated/graphql';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { sizeLabel } from '@/lib/sizes';
import { AddToCart } from '../cart/AddToCart';
import { isOnSale, PriceTag } from './PriceTag';
import { ProductGallery } from './ProductGallery';
import { ShopTag } from './ShopTag';
import {
  availabilityOf,
  colourInStock,
  initialColourId,
  priceToShow,
  sizesFor,
  type ShopProductData,
} from './product-choice';

export interface HelpLink {
  href: string;
  label: string;
  icon: ReactNode;
}

/** What the shop offers every buyer (from its settings): free delivery, pickup, payment. */
export interface Perk {
  icon: ReactNode;
  title: string;
  text: string;
}

const AVAILABILITY_COLOUR = {
  IN_STOCK: 'green.500',
  FEW_LEFT: 'orange.500',
  SOLD_OUT: 'red.500',
  COLOUR_SOLD_OUT: 'red.500',
  CHOOSE_SIZE: 'gray.400',
} as const;

/**
 * The product: photos of the chosen colour, colour and size choice, the API's price for the choice,
 * and whether that size is in stock (never how many). The colour is kept in the link (?colour=).
 */
export function ProductView({
  product,
  requestedColour,
  sizeGuide,
  help,
  perks,
  children,
}: {
  product: ShopProductData;
  requestedColour: string | null;
  sizeGuide: string | null;
  help: HelpLink[];
  perks: Perk[];
  /** The description, below the choices. */
  children?: ReactNode;
}) {
  const locale = useLocale();
  const t = useTranslations('shop.product');
  const tc = useTranslations('shop.card');
  const [colourId, setColourId] = useState(() => initialColourId(product, requestedColour));
  const [size, setSize] = useState<ShirtSize | null>(() =>
    product.sizes.length === 1 ? (product.sizes[0] ?? null) : null,
  );
  const name = pickText(product.name, locale);
  const colour = product.colours.find((c) => c.id === colourId) ?? null;
  const sizes = sizesFor(product, colourId);
  const variant = sizes.find((s) => s.size === size)?.variant ?? null;
  const price = priceToShow(product, variant);
  const availability = availabilityOf(product, colourId, variant);

  const chooseColour = (id: string) => {
    setColourId(id);
    // Keep the size if this colour has it on sale; the link opens this colour next time.
    if (size && !sizesFor(product, id).some((s) => s.size === size && s.variant)) setSize(null);
    const url = new URL(window.location.href);
    url.searchParams.set('colour', id);
    window.history.replaceState(window.history.state, '', url);
  };

  return (
    <Grid
      templateColumns={{ base: '1fr', lg: 'minmax(0, 1.15fr) minmax(0, 1fr)' }}
      gap={{ base: '6', lg: '12' }}
      alignItems="start"
    >
      <Box position={{ lg: 'sticky' }} top={{ lg: '24' }}>
        <ProductGallery key={colourId ?? 'none'} photos={colour?.photos ?? []} name={name} />
      </Box>

      <Stack gap="6">
        <Stack gap="3">
          <Link
            asChild
            alignSelf="start"
            fontSize="xs"
            fontWeight="bold"
            textTransform="uppercase"
            letterSpacing="0.14em"
            color="fg.muted"
            _hover={{ color: 'fg', textDecoration: 'none' }}
          >
            <NextLink href={shopHref(locale, `/c/${product.category.slug}`)}>
              {pickText(product.category.name, locale)}
            </NextLink>
          </Link>
          <Heading
            as="h1"
            fontSize={{ base: '3xl', md: '4xl' }}
            fontWeight="black"
            letterSpacing="-0.03em"
            lineHeight="1.05"
            textWrap="balance"
          >
            {name}
          </Heading>
          <HStack gap="3" wrap="wrap" aria-live="polite">
            <PriceTag price={price.price} compareAt={price.compareAt} from={price.from} size="xl" />
            {!product.onSale ? (
              <ShopTag tone="out">{tc('notAvailable')}</ShopTag>
            ) : isOnSale(price.price, price.compareAt) ? (
              <ShopTag tone="sale">{tc('sale')}</ShopTag>
            ) : null}
          </HStack>
        </Stack>

        <Box h="1px" bg="border.muted" />

        {product.colours.length > 0 ? (
          <Stack as="fieldset" gap="3" border="0" p="0" m="0">
            <Text as="legend" fontSize="sm" mb="3">
              <Text as="span" fontWeight="semibold">
                {t('colour')}
              </Text>{' '}
              {colour ? pickText(colour.name, locale) : null}
            </Text>
            <HStack gap="2.5" wrap="wrap">
              {product.colours.map((c) => {
                const label = pickText(c.name, locale);
                const soldOut = !colourInStock(product, c.id);
                const checked = c.id === colourId;
                return (
                  <Box
                    as="label"
                    key={c.id}
                    title={label}
                    p="1"
                    rounded="full"
                    borderWidth="2px"
                    borderColor={checked ? 'brand.solid' : 'transparent'}
                    transition="border-color 0.15s"
                    _hover={checked ? undefined : { borderColor: 'border.emphasized' }}
                    cursor="pointer"
                    _focusWithin={{
                      outline: '2px solid',
                      outlineColor: 'colorPalette.focusRing',
                      outlineOffset: '2px',
                    }}
                  >
                    <VisuallyHidden asChild>
                      <input
                        type="radio"
                        name="colour"
                        value={c.id}
                        checked={checked}
                        onChange={() => chooseColour(c.id)}
                        aria-label={soldOut ? t('soldOutOption', { option: label }) : label}
                      />
                    </VisuallyHidden>
                    <Box
                      boxSize="9"
                      rounded="full"
                      borderWidth="1px"
                      borderColor="blackAlpha.200"
                      position="relative"
                      overflow="hidden"
                      style={{ background: c.hex }}
                      opacity={soldOut ? 0.5 : 1}
                    >
                      {soldOut ? <SoldOutLine /> : null}
                    </Box>
                  </Box>
                );
              })}
            </HStack>
          </Stack>
        ) : null}

        <Stack as="fieldset" gap="3" border="0" p="0" m="0">
          <HStack
            as="legend"
            justify="space-between"
            float="left"
            width="full"
            mb="1"
            fontSize="sm"
          >
            <Text as="span" fontWeight="semibold">
              {t('size')}
            </Text>
            {sizeGuide ? (
              <Link
                asChild
                fontSize="sm"
                fontWeight="medium"
                textDecoration="underline"
                textUnderlineOffset="3px"
              >
                <NextLink href={sizeGuide}>{t('sizeGuide')}</NextLink>
              </Link>
            ) : null}
          </HStack>
          <HStack gap="2" wrap="wrap">
            {sizes.map(({ size: s, variant: v }) => {
              const label = sizeLabel(s);
              const unavailable = !v || !v.inStock;
              const checked = s === size;
              return (
                <Box
                  as="label"
                  key={s}
                  position="relative"
                  minW="14"
                  h="12"
                  px="4"
                  display="grid"
                  placeItems="center"
                  rounded="full"
                  borderWidth="1px"
                  borderColor={checked ? 'brand.solid' : 'border.emphasized'}
                  bg={checked ? 'brand.solid' : 'transparent'}
                  color={checked ? 'brand.contrast' : unavailable ? 'fg.subtle' : 'fg'}
                  fontWeight="semibold"
                  transition="background-color 0.15s, border-color 0.15s"
                  _hover={unavailable || checked ? undefined : { borderColor: 'brand.solid' }}
                  cursor={unavailable ? 'not-allowed' : 'pointer'}
                  overflow="hidden"
                  _focusWithin={{
                    outline: '2px solid',
                    outlineColor: 'colorPalette.focusRing',
                    outlineOffset: '2px',
                  }}
                >
                  <VisuallyHidden asChild>
                    <input
                      type="radio"
                      name="size"
                      value={s}
                      checked={checked}
                      disabled={unavailable}
                      onChange={() => setSize(s)}
                      aria-label={unavailable ? t('soldOutOption', { option: label }) : label}
                    />
                  </VisuallyHidden>
                  {label}
                  {unavailable ? <SoldOutLine /> : null}
                </Box>
              );
            })}
          </HStack>
          <HStack
            gap="2"
            alignSelf="start"
            px="3"
            py="1.5"
            rounded="full"
            bg="bg.subtle"
            fontSize="sm"
            fontWeight="medium"
            aria-live="polite"
          >
            <Box boxSize="2" rounded="full" bg={AVAILABILITY_COLOUR[availability]} />
            <Text>{t(`availability.${availability}`)}</Text>
          </HStack>
        </Stack>

        <AddToCart variant={variant} notAvailable={!product.onSale} />

        {perks.length > 0 ? (
          <Stack gap="0" rounded="2xl" bg="bg.subtle" px="5" py="1">
            {perks.map((p, i) => (
              <HStack
                key={p.title}
                gap="4"
                py="3.5"
                borderTopWidth={i > 0 ? '1px' : '0'}
                borderColor="border.muted"
              >
                <Box
                  display="grid"
                  placeItems="center"
                  boxSize="10"
                  flexShrink={0}
                  rounded="full"
                  bg="bg"
                  shadow="xs"
                >
                  {p.icon}
                </Box>
                <Stack gap="0">
                  <Text fontSize="sm" fontWeight="bold">
                    {p.title}
                  </Text>
                  <Text fontSize="sm" color="fg.muted">
                    {p.text}
                  </Text>
                </Stack>
              </HStack>
            ))}
          </Stack>
        ) : null}

        {help.length > 0 ? (
          <Stack gap="0" borderTopWidth="1px">
            {help.map((h) => (
              <Link
                asChild
                key={h.href}
                py="3"
                borderBottomWidth="1px"
                fontSize="sm"
                gap="3"
                _hover={{ textDecoration: 'none', bg: 'bg.subtle' }}
              >
                <NextLink href={h.href}>
                  {h.icon}
                  {h.label}
                </NextLink>
              </Link>
            ))}
          </Stack>
        ) : null}

        {children}
      </Stack>
    </Grid>
  );
}

/** The diagonal line over a sold-out colour or size. */
function SoldOutLine() {
  return (
    <Box
      position="absolute"
      inset="0"
      pointerEvents="none"
      style={{
        background:
          'linear-gradient(to top right, transparent calc(50% - 0.5px), currentColor calc(50% - 0.5px), currentColor calc(50% + 0.5px), transparent calc(50% + 0.5px))',
      }}
      color="fg.muted"
    />
  );
}
