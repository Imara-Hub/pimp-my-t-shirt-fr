import { Box, Container, Heading, Stack } from '@chakra-ui/react';
import { apiLanguage } from '@/i18n/locales';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { cache } from 'react';
import { ShopProductDocument, ShopProductsDocument } from '@/graphql/generated/graphql';
import { Breadcrumbs } from '@/features/shop/Breadcrumbs';
import { ReturnIcon, TruckIcon } from '@/features/shop/Icons';
import { infoPageSlug } from '@/features/shop/info-page-slug';
import { shopMetadata } from '@/features/shop/metadata';
import { Paragraphs } from '@/features/shop/Paragraphs';
import { ProductRow } from '@/features/shop/ProductRow';
import { ProductView, type HelpLink, type Perk } from '@/features/shop/ProductView';
import { deliveryPerks } from '@/features/shop/perks';
import { PhoneIcon } from '@/features/shop/SocialIcons';
import { SectionHeading } from '@/features/shop/SectionHeading';
import { getShopLayout, shopQuery } from '@/features/shop/server';
import { pickText } from '@/lib/pick-text';
import { safeDecode } from '@/lib/safe-decode';
import { shopHref } from '@/lib/shop-path';

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Published products only (the API returns null for drafts, archived and unknown slugs). */
const productOf = cache(
  async (slug: string) => (await shopQuery(ShopProductDocument, { slug })).product,
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await productOf(slug);
  if (!product) return {};
  const photo = product.colours.find((c) => c.photos.length)?.photos[0];
  const name = pickText(product.name, locale);
  return shopMetadata({
    locale,
    path: `/products/${product.slug}`,
    title: name,
    description: pickText(product.description, locale).slice(0, 200) || null,
    image: photo ? { url: photo.url, width: photo.width, height: photo.height, alt: name } : null,
  });
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const product = await productOf(slug);
  if (!product) notFound();
  const colour = (await searchParams).colour;
  // An old link (the product was renamed): send it to the current one, keeping the colour.
  if (product.slug !== safeDecode(slug)) {
    permanentRedirect(
      shopHref(
        locale,
        `/products/${product.slug}${typeof colour === 'string' ? `?colour=${encodeURIComponent(colour)}` : ''}`,
      ),
    );
  }
  const [t, { infoPages }, related] = await Promise.all([
    getTranslations('shop'),
    getShopLayout(),
    shopQuery(ShopProductsDocument, {
      first: 9,
      filter: { categoryId: product.category.id, inStock: true },
      sort: 'NEWEST',
      language: apiLanguage(locale),
    }),
  ]);
  const page = (key: string) => infoPages.find((p) => p.key === key);
  const sizeGuide = page('SIZE_GUIDE');
  const help: HelpLink[] = (
    [
      ['DELIVERY', <TruckIcon key="d" />],
      ['RETURNS', <ReturnIcon key="r" />],
    ] as const
  ).flatMap(([key, icon]) => {
    const p = page(key);
    return p
      ? [
          {
            href: shopHref(locale, `/pages/${infoPageSlug(p.key)}`),
            label: pickText(p.title, locale),
            icon,
          },
        ]
      : [];
  });
  const perks: Perk[] = [
    ...(await deliveryPerks(locale)),
    { icon: <PhoneIcon />, title: t('product.perkPay'), text: t('product.perkPayText') },
  ];
  const name = pickText(product.name, locale);
  const description = pickText(product.description, locale);
  const more = related.products.edges
    .map((e) => e.node)
    .filter((p) => p.id !== product.id)
    .slice(0, 8);
  const categoryName = pickText(product.category.name, locale);

  return (
    <Container maxW="7xl" px={{ base: '4', md: '6' }} pt={{ base: '4', md: '6' }}>
      <Stack gap={{ base: '4', md: '6' }}>
        <Breadcrumbs
          items={[
            { label: t('nav.home'), href: shopHref(locale) },
            { label: categoryName, href: shopHref(locale, `/c/${product.category.slug}`) },
            { label: name },
          ]}
        />
        <ProductView
          product={product}
          requestedColour={typeof colour === 'string' ? colour : null}
          sizeGuide={sizeGuide ? shopHref(locale, `/pages/${infoPageSlug(sizeGuide.key)}`) : null}
          help={help}
          perks={perks}
        >
          {description ? (
            <Stack gap="3" pt="2">
              <Heading as="h2" fontSize="lg" fontWeight="black">
                {t('product.description')}
              </Heading>
              <Paragraphs text={description} color="fg.muted" />
            </Stack>
          ) : null}
        </ProductView>
        {more.length > 0 ? (
          <Box as="section" mt={{ base: '8', md: '16' }}>
            <SectionHeading
              eyebrow={t('product.relatedEyebrow')}
              href={shopHref(locale, `/c/${product.category.slug}`)}
              linkLabel={t('home.viewAll')}
            >
              {t('product.related', { category: categoryName })}
            </SectionHeading>
            <ProductRow products={more} />
          </Box>
        ) : null}
      </Stack>
    </Container>
  );
}
