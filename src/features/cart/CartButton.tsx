'use client';

import { Box, Link } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { shopHref } from '@/lib/shop-path';
import { CartIcon } from '../shop/Icons';
import { useCart } from './CartProvider';

/** The bag in the header, with the number of items the API counts in the cart. */
export function CartButton() {
  const locale = useLocale();
  const t = useTranslations('shop.cart');
  const { quote } = useCart();
  const count = quote?.itemCount ?? 0;
  return (
    <Link
      asChild
      position="relative"
      display="grid"
      placeItems="center"
      boxSize="10"
      fontSize="xl"
      rounded="full"
      color="fg"
      _hover={{ bg: 'blackAlpha.100', textDecoration: 'none' }}
      focusVisibleRing="outside"
    >
      <NextLink href={shopHref(locale, '/cart')} aria-label={t('openCart', { count })}>
        <CartIcon />
        {count > 0 ? (
          <Box
            as="span"
            position="absolute"
            top="0"
            insetEnd="0"
            minW="4.5"
            h="4.5"
            px="1"
            display="grid"
            placeItems="center"
            rounded="full"
            bg="accent.solid"
            color="accent.contrast"
            fontSize="2xs"
            fontWeight="bold"
            lineHeight="1"
            aria-hidden="true"
          >
            {count > 99 ? '99+' : count}
          </Box>
        ) : null}
      </NextLink>
    </Link>
  );
}
