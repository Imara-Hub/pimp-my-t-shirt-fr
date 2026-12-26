import { Box } from '@chakra-ui/react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { CartProvider } from '@/features/cart/CartProvider';
import { OrdersClosedBar } from '@/features/shop/OrdersClosedBar';
import { getShopLayout } from '@/features/shop/server';
import { ShopFooter } from '@/features/shop/ShopFooter';
import { ShopHeader } from '@/features/shop/ShopHeader';
import { isLocale } from '@/i18n/locales';
import { pickText } from '@/lib/pick-text';
import { SITE_URL } from '@/lib/site-url';
import { SHOP_COLOURS } from '@/theme/shop-colours';

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [{ shop }, t] = await Promise.all([getShopLayout(), getTranslations('shop.meta')]);
  const name = pickText(shop.name, locale);
  return {
    metadataBase: new URL(SITE_URL),
    // absolute: the app layout above would otherwise wrap the shop's name in its own template.
    title: { absolute: name, template: `%s · ${name}` },
    description: t('description'),
    openGraph: { siteName: name, ...(shop.logoUrl ? { images: [shop.logoUrl] } : {}) },
    ...(shop.logoThumbnailUrl ? { icons: { icon: shop.logoThumbnailUrl } } : {}),
  };
}

/** The shop, in Swahili (/sw) or English (/en): header, page, footer. Always light. */
export default async function ShopLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { ordering } = await getShopLayout();
  return (
    // The shop keeps its light look whatever the phone's dark mode (the photos are made for it).
    <Box
      className="chakra-theme light"
      css={SHOP_COLOURS}
      colorPalette="brand"
      bg="bg"
      color="fg"
      minH="100dvh"
      display="flex"
      flexDirection="column"
    >
      <CartProvider ordersOpen={ordering.ordersOpen}>
        {ordering.ordersOpen ? null : <OrdersClosedBar />}
        <ShopHeader locale={locale} />
        <Box as="main" id="main" flex="1">
          {children}
        </Box>
        <ShopFooter locale={locale} />
      </CartProvider>
    </Box>
  );
}
