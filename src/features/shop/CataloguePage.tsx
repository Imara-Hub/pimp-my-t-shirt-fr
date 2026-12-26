import { Box, Container, Grid, Heading, HStack, Link, Stack, Text } from '@chakra-ui/react';
import { apiLanguage } from '@/i18n/locales';
import NextLink from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ShopProductsDocument, type ShopCategoryFragment } from '@/graphql/generated/graphql';
import { formatTzs } from '@/lib/money';
import { pickText } from '@/lib/pick-text';
import { sizeLabel } from '@/lib/sizes';
import { shopHref } from '@/lib/shop-path';
import { Breadcrumbs } from './Breadcrumbs';
import {
  catalogueFilter,
  catalogueSearch,
  clearFiltersHref,
  filterChips,
  PAGE_SIZE,
  type FilterChip,
  parseCatalogueParams,
} from './catalogue-params';
import { CatalogueFilters } from './CatalogueFilters';
import { CatalogueToolbar } from './CatalogueToolbar';
import { CloseIcon, SearchIcon } from './Icons';
import { LoadMoreProducts } from './LoadMoreProducts';
import { ProductGrid } from './ProductGrid';
import { getShopLayout, shopQuery } from './server';
import { NO_SCROLLBAR } from './scroll';
import { ShopImage } from './ShopImage';

type SearchParams = Record<string, string | string[] | undefined>;

/** A product list: all products (with a category choice) or one category's products. */
export async function CataloguePage({
  locale,
  searchParams,
  category = null,
}: {
  locale: string;
  searchParams: SearchParams;
  /** A category page; null for all products. */
  category?: ShopCategoryFragment | null;
}) {
  const [t, { categories }] = await Promise.all([getTranslations('shop'), getShopLayout()]);
  const params = parseCatalogueParams(
    category ? { ...searchParams, category: undefined } : searchParams,
  );
  const basePath = shopHref(locale, category ? `/c/${category.slug}` : '/products');
  const chosen = category ?? categories.find((c) => c.slug === params.category) ?? null;
  const variables = {
    first: PAGE_SIZE,
    filter: catalogueFilter(params, chosen?.id ?? null),
    sort: params.sort,
    language: apiLanguage(locale),
  };
  const { products } = await shopQuery(ShopProductsDocument, variables);

  const name = chosen ? pickText(chosen.name, locale) : t('catalogue.title');
  const title = params.q ? t('catalogue.searchTitle', { q: params.q }) : name;
  const description = chosen ? pickText(chosen.description, locale) : '';
  const list = products.edges.map((e) => e.node);
  const tc = await getTranslations('enums.colourFamily');
  const chips = filterChips(params, basePath);
  const chipLabel = (chip: FilterChip): string => {
    switch (chip.kind) {
      case 'size':
        return t('catalogue.sizeChip', { size: sizeLabel(chip.value) });
      case 'colour':
        return tc(chip.value);
      case 'price':
        if (chip.min !== null && chip.max !== null) {
          return t('catalogue.priceRange', { min: formatTzs(chip.min), max: formatTzs(chip.max) });
        }
        return chip.min !== null
          ? t('catalogue.priceFrom', { min: formatTzs(chip.min) })
          : t('catalogue.priceTo', { max: formatTzs(chip.max ?? 0) });
      case 'stock':
        return t('catalogue.inStock');
    }
  };

  return (
    <Container maxW="7xl" px={{ base: '4', md: '6' }} pt={{ base: '4', md: '6' }}>
      <Stack gap={{ base: '4', md: '6' }}>
        <Breadcrumbs
          items={[
            { label: t('nav.home'), href: shopHref(locale) },
            ...(chosen && !category ? [{ label: t('catalogue.title'), href: basePath }] : []),
            { label: name },
          ]}
        />
        <Box
          position="relative"
          rounded={{ base: '2xl', md: '3xl' }}
          overflow="hidden"
          bg="#0b2a6b"
          color="white"
          minH={{ base: '40', md: '56' }}
          display="flex"
          alignItems="end"
        >
          {category?.imageUrl ? (
            <Box position="absolute" inset="0">
              <ShopImage
                src={category.imageUrl}
                thumb={category.imageThumbnailUrl}
                width={1200}
                height={800}
                alt=""
                sizes="(min-width: 80rem) 80rem, 100vw"
                priority
              />
            </Box>
          ) : null}
          <Box
            position="absolute"
            inset="0"
            bgImage={
              category?.imageUrl
                ? 'linear-gradient(to right, rgb(0 0 0 / 0.8), rgb(0 0 0 / 0.45) 55%, rgb(0 0 0 / 0.1))'
                : 'radial-gradient(circle at 85% 20%, rgb(56 189 248 / 0.35), transparent 45%), radial-gradient(circle at 10% 110%, rgb(56 189 248 / 0.18), transparent 40%)'
            }
          />
          <Stack position="relative" gap="2" p={{ base: '6', md: '10' }} maxW="2xl">
            <HStack
              gap="2"
              fontSize="xs"
              fontWeight="bold"
              letterSpacing="0.2em"
              color="accent.300"
              textTransform="uppercase"
            >
              <Box h="2px" w="6" bg="accent.solid" rounded="full" />
              <Text>{params.q ? t('catalogue.searchEyebrow') : t('catalogue.eyebrow')}</Text>
            </HStack>
            <Heading
              as="h1"
              fontSize={{ base: '3xl', md: '5xl' }}
              fontWeight="black"
              letterSpacing="-0.03em"
              lineHeight="1"
              textWrap="balance"
            >
              {title}
            </Heading>
            <Text color="whiteAlpha.800" fontSize={{ base: 'sm', md: 'md' }} textWrap="pretty">
              {description || (chosen ? '' : t('catalogue.intro'))}
            </Text>
          </Stack>
        </Box>

        <HStack
          as="nav"
          aria-label={t('catalogue.chooseCategory')}
          gap="2"
          overflowX="auto"
          mx={{ base: '-4', md: '0' }}
          px={{ base: '4', md: '0' }}
          pb="1"
          css={NO_SCROLLBAR}
        >
          {[
            { href: shopHref(locale, '/products'), label: t('catalogue.all'), current: !chosen },
            ...categories.map((c) => ({
              href: shopHref(locale, `/c/${c.slug}`),
              label: pickText(c.name, locale),
              current: chosen?.id === c.id,
            })),
          ].map((c) => (
            <Link
              key={c.href}
              asChild
              flexShrink={0}
              h="10"
              px="5"
              display="inline-flex"
              alignItems="center"
              rounded="full"
              fontSize="sm"
              fontWeight="semibold"
              whiteSpace="nowrap"
              borderWidth="1px"
              bg={c.current ? 'brand.solid' : 'transparent'}
              color={c.current ? 'brand.contrast' : 'fg'}
              borderColor={c.current ? 'brand.solid' : 'border.emphasized'}
              transition="background-color 0.15s, border-color 0.15s"
              _hover={{ borderColor: 'brand.solid', textDecoration: 'none' }}
              focusVisibleRing="outside"
            >
              <NextLink href={c.href} aria-current={c.current ? 'page' : undefined}>
                {c.label}
              </NextLink>
            </Link>
          ))}
        </HStack>

        <Grid
          templateColumns={{ base: '1fr', lg: '240px 1fr' }}
          gap={{ base: '4', lg: '10' }}
          alignItems="start"
        >
          <Box
            as="aside"
            hideBelow="lg"
            position="sticky"
            top="24"
            aria-label={t('catalogue.filters')}
          >
            <CatalogueFilters
              key={catalogueSearch(params)}
              params={params}
              basePath={basePath}
              idPrefix="side"
            />
          </Box>
          <Stack gap={{ base: '4', md: '6' }} minW="0">
            <CatalogueToolbar params={params} basePath={basePath} />
            {chips.length > 0 ? (
              <HStack gap="2" wrap="wrap" role="group" aria-label={t('catalogue.chosen')}>
                {chips.map((chip) => {
                  const label = chipLabel(chip);
                  return (
                    <Link
                      key={chip.href + label}
                      asChild
                      h="8"
                      ps="3.5"
                      pe="2.5"
                      gap="1.5"
                      display="inline-flex"
                      alignItems="center"
                      rounded="full"
                      bg="bg.muted"
                      fontSize="sm"
                      fontWeight="medium"
                      _hover={{ bg: 'bg.emphasized', textDecoration: 'none' }}
                      focusVisibleRing="outside"
                    >
                      <NextLink
                        href={chip.href}
                        scroll={false}
                        aria-label={t('catalogue.remove', { label })}
                      >
                        {label}
                        <CloseIcon />
                      </NextLink>
                    </Link>
                  );
                })}
                <Link
                  asChild
                  fontSize="sm"
                  fontWeight="semibold"
                  textDecoration="underline"
                  textUnderlineOffset="3px"
                  ms="1"
                >
                  <NextLink href={clearFiltersHref(params, basePath)} scroll={false}>
                    {t('catalogue.clearAll')}
                  </NextLink>
                </Link>
              </HStack>
            ) : null}
            {list.length === 0 ? (
              <Stack
                py="16"
                px="6"
                align="center"
                textAlign="center"
                gap="2"
                rounded="3xl"
                bg="bg.subtle"
              >
                <Box
                  display="grid"
                  placeItems="center"
                  boxSize="14"
                  rounded="full"
                  bg="bg.muted"
                  mb="2"
                  fontSize="xl"
                >
                  <SearchIcon />
                </Box>
                <Text fontWeight="bold" fontSize="lg">
                  {t('catalogue.empty')}
                </Text>
                <Text color="fg.muted" fontSize="sm">
                  {t('catalogue.emptyHint')}
                </Text>
                <Link
                  asChild
                  mt="4"
                  h="11"
                  px="6"
                  display="inline-flex"
                  alignItems="center"
                  rounded="full"
                  bg="brand.solid"
                  color="brand.contrast"
                  fontSize="sm"
                  fontWeight="bold"
                  _hover={{ opacity: 0.9, textDecoration: 'none' }}
                >
                  <NextLink href={basePath}>{t('catalogue.clear')}</NextLink>
                </Link>
              </Stack>
            ) : (
              <Box>
                <ProductGrid products={list} priority={category?.imageUrl ? 0 : 2} />
                <LoadMoreProducts
                  key={catalogueSearch(params)}
                  variables={variables}
                  endCursor={products.pageInfo.endCursor ?? null}
                  hasNextPage={products.pageInfo.hasNextPage}
                />
              </Box>
            )}
          </Stack>
        </Grid>
      </Stack>
    </Container>
  );
}
