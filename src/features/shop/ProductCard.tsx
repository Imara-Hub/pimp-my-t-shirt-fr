import { Box, HStack, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ProductCardFragment } from '@/graphql/generated/graphql';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { ArrowIcon } from './ArrowIcon';
import styles from './card.module.css';
import { isOnSale, PriceTag } from './PriceTag';
import { ShopImage } from './ShopImage';
import { ShopTag } from './ShopTag';

/** Grid column widths, for the photo's `sizes` (2 columns on phones, up to 4 on wide screens). */
const CARD_SIZES = '(min-width: 80em) 300px, (min-width: 48em) 30vw, 50vw';

/**
 * One product in a list: photo (the second photo on hover), its category, name, price and colours.
 * `isNew` adds a "New" tag (the new arrivals row). Works in server and client components (the
 * list's "show more" adds cards in the browser).
 */
export function ProductCard({
  product,
  priority = false,
  isNew = false,
}: {
  product: ProductCardFragment;
  /** The first cards on a page (the main picture loads first). */
  priority?: boolean;
  isNew?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations('shop.card');
  const name = pickText(product.name, locale);
  const category = pickText(product.category.name, locale);
  const colour = product.colours.find((c) => c.photos.length > 0) ?? product.colours[0];
  const [photo, second] = colour?.photos ?? [];
  const onSale = isOnSale(product.price, product.compareAtPrice);
  const shown = product.colours.slice(0, 5);

  return (
    <Stack asChild gap="3" className={styles.card} rounded="2xl" focusVisibleRing="outside">
      <NextLink href={shopHref(locale, `/products/${product.slug}`)}>
        <Box
          className={styles.frame}
          position="relative"
          aspectRatio="1"
          bg="gray.100"
          rounded="2xl"
          overflow="hidden"
        >
          <Box
            className={styles.photo}
            position="absolute"
            inset="0"
            opacity={product.inStock ? 1 : 0.55}
          >
            {photo ? (
              <ShopImage
                src={photo.url}
                thumb={photo.thumbnailUrl}
                width={photo.width}
                height={photo.height}
                alt={name}
                sizes={CARD_SIZES}
                priority={priority}
              />
            ) : null}
            {second ? (
              <Box className={styles.second} position="absolute" inset="0" hideBelow="md">
                <ShopImage
                  src={second.url}
                  thumb={second.thumbnailUrl}
                  width={second.width}
                  height={second.height}
                  alt=""
                  sizes={CARD_SIZES}
                />
              </Box>
            ) : null}
          </Box>
          <HStack position="absolute" top="3" insetStart="3" gap="1.5">
            {!product.onSale ? (
              <ShopTag tone="out">{t('notAvailable')}</ShopTag>
            ) : !product.inStock ? (
              <ShopTag tone="out">{t('soldOut')}</ShopTag>
            ) : (
              <>
                {isNew ? <ShopTag tone="new">{t('new')}</ShopTag> : null}
                {onSale ? <ShopTag tone="sale">{t('sale')}</ShopTag> : null}
              </>
            )}
          </HStack>
          <HStack
            className={styles.peek}
            position="absolute"
            insetX="3"
            bottom="3"
            justify="center"
            gap="2"
            h="10"
            rounded="full"
            bg="white"
            color="gray.900"
            fontSize="sm"
            fontWeight="semibold"
            shadow="md"
            hideBelow="md"
            aria-hidden="true"
          >
            {t('view')}
            <ArrowIcon size={15} />
          </HStack>
        </Box>
        <Stack gap="1.5" px="0.5">
          <Text
            fontSize="2xs"
            fontWeight="semibold"
            letterSpacing="0.12em"
            textTransform="uppercase"
            color="fg.muted"
            lineClamp={1}
          >
            {category}
          </Text>
          <Text
            fontSize={{ base: 'sm', md: 'md' }}
            fontWeight="semibold"
            lineHeight="1.3"
            lineClamp={2}
          >
            {name}
          </Text>
          <HStack justify="space-between" align="center" gap="2" wrap="wrap">
            <PriceTag
              price={product.price}
              compareAt={product.compareAtPrice}
              from={product.priceRange.min !== product.priceRange.max}
            />
            {product.colours.length > 1 ? (
              <HStack gap="1" aria-label={t('colours', { count: product.colours.length })}>
                {shown.map((c) => (
                  <Box
                    key={c.id}
                    boxSize="3.5"
                    rounded="full"
                    borderWidth="2px"
                    borderColor="white"
                    outline="1px solid"
                    outlineColor="blackAlpha.200"
                    style={{ background: c.hex }}
                    title={pickText(c.name, locale)}
                  />
                ))}
                {product.colours.length > shown.length ? (
                  <Text as="span" fontSize="xs" color="fg.muted" fontWeight="medium">
                    {t('moreColours', { count: product.colours.length - shown.length })}
                  </Text>
                ) : null}
              </HStack>
            ) : null}
          </HStack>
        </Stack>
      </NextLink>
    </Stack>
  );
}
