import { Box, HStack, Link, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { CartButton } from '@/features/cart/CartButton';
import { formatTzs } from '@/lib/money';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { HeaderScroll } from './HeaderScroll';
import { MobileMenu } from './MobileMenu';
import { navLinks, type NavLink } from './nav-links';
import { NavLinks } from './NavLinks';
import { PhoneSearch } from './PhoneSearch';
import { SearchBox } from './SearchBox';
import { getShopLayout } from './server';
import styles from './shop-header.module.css';
import { ShopLocaleSwitch } from './ShopLocaleSwitch';

const BAR_ID = 'shop-top-bar';

/**
 * The free-delivery note (scrolls away), then the glass top bar: menu (phones), logo, categories
 * (computers), search and language. One row, so it never takes much of a phone screen.
 */
export async function ShopHeader({ locale }: { locale: string }) {
  const [{ shop, categories, infoPages, deliveryOptions }, t] = await Promise.all([
    getShopLayout(),
    getTranslations('shop'),
  ]);
  const name = pickText(shop.name, locale);
  const links = navLinks({ categories, infoPages }, locale);
  const shopLinks: NavLink[] = [
    { href: shopHref(locale, '/products'), label: t('nav.allProducts') },
    ...links.categories,
  ];
  const freeFrom = deliveryOptions.freeDeliveryMinAmount;

  return (
    <>
      {freeFrom !== null && freeFrom !== undefined ? (
        <Box bg="brand.solid" color="brand.contrast" textAlign="center" py="1.5" px="4">
          <Text fontSize="xs" fontWeight="medium">
            {t('freeDelivery', { amount: formatTzs(freeFrom) })}
          </Text>
        </Box>
      ) : null}
      <header id={BAR_ID} className={styles.wrap}>
        <div className={styles.bar}>
          <HStack
            h={{ base: '14', md: '14' }}
            ps={{ base: '2', md: '3' }}
            pe={{ base: '2', md: '3' }}
            gap={{ base: '1', md: '4' }}
          >
            <MobileMenu shop={shopLinks} help={links.help} />
            <Link
              asChild
              _hover={{ textDecoration: 'none' }}
              flexShrink={0}
              rounded="full"
              focusVisibleRing="outside"
            >
              <NextLink href={shopHref(locale)} aria-label={t('nav.homeOf', { name })}>
                <HStack gap="2" pe="1">
                  {shop.logoThumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={shop.logoThumbnailUrl}
                      alt=""
                      width={36}
                      height={36}
                      style={{ borderRadius: '50%' }}
                    />
                  ) : null}
                  <Text
                    fontWeight="black"
                    letterSpacing="tight"
                    fontSize={{ base: 'md', md: 'lg' }}
                    textTransform="uppercase"
                    whiteSpace="nowrap"
                  >
                    {name}
                  </Text>
                </HStack>
              </NextLink>
            </Link>
            <Box flex="1" minW="0" display="flex" justifyContent="center">
              <NavLinks links={shopLinks} label={t('nav.mainNav')} />
            </Box>
            <Box w={{ md: '64', lg: '44', xl: '56' }} hideBelow="md" flexShrink={0}>
              <SearchBox locale={locale} />
            </Box>
            <Box hideBelow="lg">
              <ShopLocaleSwitch />
            </Box>
            <PhoneSearch locale={locale} />
            <CartButton />
          </HStack>
        </div>
      </header>
      <HeaderScroll targetId={BAR_ID} />
    </>
  );
}
