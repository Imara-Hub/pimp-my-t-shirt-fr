import { Box, Container, Heading, Stack, Text } from '@chakra-ui/react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { cache } from 'react';
import { ShopInfoPageDocument } from '@/graphql/generated/graphql';
import { Breadcrumbs } from '@/features/shop/Breadcrumbs';
import { infoPageKeyOf, infoPageSlug } from '@/features/shop/info-page-slug';
import { shopMetadata } from '@/features/shop/metadata';
import { Paragraphs } from '@/features/shop/Paragraphs';
import { shopQuery } from '@/features/shop/server';
import { ShopImage } from '@/features/shop/ShopImage';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';

type Props = { params: Promise<{ locale: string; key: string }> };

/** A published info page (about, delivery, size guide...), or null. */
const pageOf = cache(async (slug: string) => {
  const key = infoPageKeyOf(slug);
  return key ? (await shopQuery(ShopInfoPageDocument, { key })).infoPage : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, key } = await params;
  const page = await pageOf(key);
  if (!page) return {};
  return shopMetadata({
    locale,
    path: `/pages/${infoPageSlug(page.key)}`,
    title: pickText(page.title, locale),
    description: pickText(page.intro, locale).slice(0, 200) || null,
    image: page.imageUrl ? { url: page.imageUrl } : null,
  });
}

/** Plain text from the dashboard, in sections; an optional picture (e.g. the size chart). */
export default async function InfoPage({ params }: Props) {
  const { locale, key } = await params;
  const page = await pageOf(key);
  if (!page) notFound();
  const t = await getTranslations('shop');
  const title = pickText(page.title, locale);
  const intro = pickText(page.intro, locale);

  return (
    <Container maxW="3xl" px={{ base: '4', md: '6' }} pt={{ base: '4', md: '6' }}>
      <Stack gap="6">
        <Breadcrumbs items={[{ label: t('nav.home'), href: shopHref(locale) }, { label: title }]} />
        <Stack gap="3">
          <Heading
            as="h1"
            fontSize={{ base: '2xl', md: '4xl' }}
            fontWeight="black"
            letterSpacing="tight"
          >
            {title}
          </Heading>
          {intro ? (
            <Text fontSize={{ base: 'md', md: 'lg' }} color="fg.muted" whiteSpace="pre-line">
              {intro}
            </Text>
          ) : null}
        </Stack>
        {page.imageUrl ? (
          <Box rounded="lg" overflow="hidden" bg="bg.muted">
            <ShopImage
              src={page.imageUrl}
              thumb={page.imageThumbnailUrl}
              thumbWidth={640}
              width={1600}
              height={900}
              alt={title}
              sizes="(min-width: 48em) 768px, 100vw"
              fit="contain"
              style={{ height: 'auto' }}
              priority
            />
          </Box>
        ) : null}
        {page.sections.map((s, i) => {
          const heading = pickText(s.heading, locale);
          return (
            <Stack key={i} gap="2" as="section">
              {heading ? (
                <Heading as="h2" fontSize={{ base: 'lg', md: 'xl' }} fontWeight="bold">
                  {heading}
                </Heading>
              ) : null}
              <Paragraphs text={pickText(s.body, locale)} />
            </Stack>
          );
        })}
      </Stack>
    </Container>
  );
}
