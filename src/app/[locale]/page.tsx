import { Container, Stack, Text } from '@chakra-ui/react';
import { apiLanguage } from '@/i18n/locales';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ShopHomeDocument, ShopProductsDocument } from '@/graphql/generated/graphql';
import { CategoryTiles } from '@/features/shop/CategoryTiles';
import { HomeBanners } from '@/features/shop/HomeBanners';
import { shopMetadata } from '@/features/shop/metadata';
import { ProductRow } from '@/features/shop/ProductRow';
import { SectionHeading } from '@/features/shop/SectionHeading';
import { getShopLayout, shopQuery } from '@/features/shop/server';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [{ shop }, t] = await Promise.all([getShopLayout(), getTranslations('shop.meta')]);
  return shopMetadata({
    locale,
    path: '',
    description: t('description'),
    image: shop.logoUrl ? { url: shop.logoUrl } : null,
  });
}

/** Banners, categories and the featured sections chosen in the dashboard (else the newest). */
export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  const [t, { categories }, home] = await Promise.all([
    getTranslations('shop'),
    getShopLayout(),
    shopQuery(ShopHomeDocument),
  ]);
  const newest =
    home.homeSections.length === 0
      ? (
          await shopQuery(ShopProductsDocument, {
            first: 8,
            sort: 'NEWEST',
            language: apiLanguage(locale),
          })
        ).products.edges.map((e) => e.node)
      : [];
  const allProducts = shopHref(locale, '/products');
  const nothingYet =
    home.homeBanners.length === 0 &&
    categories.length === 0 &&
    home.homeSections.length === 0 &&
    newest.length === 0;

  return (
    <Stack gap={{ base: '10', md: '16' }}>
      <HomeBanners banners={home.homeBanners} locale={locale} />
      <Container maxW="7xl" px={{ base: '4', md: '6' }}>
        <Stack gap={{ base: '12', md: '16' }}>
          {nothingYet ? (
            <Stack
              align="center"
              textAlign="center"
              gap="2"
              py={{ base: '16', md: '24' }}
              px="6"
              mt={{ base: '6', md: '10' }}
              rounded="3xl"
              bg="bg.subtle"
            >
              <Text as="h1" fontWeight="bold" fontSize={{ base: 'xl', md: '2xl' }}>
                {t('home.empty')}
              </Text>
              <Text color="fg.muted" maxW="md">
                {t('home.emptyHint')}
              </Text>
            </Stack>
          ) : null}
          {categories.length > 0 ? (
            <section>
              <SectionHeading
                eyebrow={t('home.categoriesEyebrow')}
                intro={t('home.categoriesIntro')}
                href={allProducts}
                linkLabel={t('home.viewAll')}
              >
                {t('home.categories')}
              </SectionHeading>
              <CategoryTiles categories={categories} locale={locale} />
            </section>
          ) : null}
          {home.homeSections.map((s) => (
            <section key={s.id}>
              <SectionHeading
                eyebrow={t('home.sectionEyebrow')}
                href={allProducts}
                linkLabel={t('home.viewAll')}
              >
                {pickText(s.title, locale)}
              </SectionHeading>
              <ProductRow products={s.products.slice(0, 8)} />
            </section>
          ))}
          {newest.length > 0 ? (
            <section>
              <SectionHeading
                eyebrow={t('home.newArrivalsEyebrow')}
                intro={t('home.newArrivalsIntro')}
                href={allProducts}
                linkLabel={t('home.viewAllNew')}
              >
                {t('home.newArrivals')}
              </SectionHeading>
              <ProductRow products={newest} isNew />
            </section>
          ) : null}
        </Stack>
      </Container>
    </Stack>
  );
}
