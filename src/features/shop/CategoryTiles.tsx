import { Box, HStack, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import type { ShopCategoryFragment } from '@/graphql/generated/graphql';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { ArrowIcon } from './ArrowIcon';
import { ShopImage } from './ShopImage';
import styles from './tiles.module.css';

/**
 * A card per category with its picture from the dashboard: on phones one row that swipes, on
 * computers a grid where, with 5 or 9 categories, the first one is a big feature card.
 */
export function CategoryTiles({
  categories,
  locale,
}: {
  categories: ShopCategoryFragment[];
  locale: string;
}) {
  const count = categories.length;
  const feature = count === 5 || count === 9;
  const columns = feature ? 4 : Math.min(4, Math.max(2, count));

  return (
    <Box
      className={styles.row}
      display={{ base: 'flex', md: 'grid' }}
      gap={{ base: '3', md: '4', lg: '5' }}
      overflowX={{ base: 'auto', md: 'visible' }}
      mx={{ base: '-4', md: '0' }}
      px={{ base: '4', md: '0' }}
      pb={{ base: '2', md: '0' }}
      gridTemplateColumns={{
        md: 'repeat(3, minmax(0, 1fr))',
        lg: `repeat(${columns}, minmax(0, 1fr))`,
      }}
      gridAutoRows={{ lg: feature ? 'minmax(0, 1fr)' : undefined }}
    >
      {categories.map((c, i) => {
        const big = feature && i === 0;
        return (
          <Card
            key={c.id}
            category={c}
            locale={locale}
            big={big}
            gridColumn={{ lg: big ? 'span 2' : undefined }}
            gridRow={{ lg: big ? 'span 2' : undefined }}
          />
        );
      })}
    </Box>
  );
}

function Card({
  category: c,
  locale,
  big,
  gridColumn,
  gridRow,
}: {
  category: ShopCategoryFragment;
  locale: string;
  big: boolean;
  gridColumn: { lg?: string };
  gridRow: { lg?: string };
}) {
  const name = pickText(c.name, locale);
  const description = c.description ? pickText(c.description, locale) : '';
  return (
    <Box
      asChild
      className={styles.card}
      position="relative"
      flex={{ base: '0 0 60%', sm: '0 0 40%', md: 'initial' }}
      aspectRatio={
        big ? { base: '1 / 1', md: '16 / 10', lg: 'auto' } : { base: '1 / 1', md: '16 / 10' }
      }
      minH={big ? { lg: 'full' } : undefined}
      gridColumn={gridColumn}
      gridRow={gridRow}
      rounded="2xl"
      overflow="hidden"
      bg="gray.200"
      focusVisibleRing="outside"
      _hover={{ textDecoration: 'none' }}
    >
      <NextLink href={shopHref(locale, `/c/${c.slug}`)}>
        {c.imageUrl ? (
          <Box className={styles.media} position="absolute" inset="0">
            <ShopImage
              src={c.imageUrl}
              thumb={c.imageThumbnailUrl}
              width={1200}
              height={800}
              alt=""
              sizes={
                big
                  ? '(min-width: 62em) 40vw, (min-width: 48em) 33vw, 72vw'
                  : '(min-width: 62em) 20vw, (min-width: 48em) 33vw, 72vw'
              }
            />
          </Box>
        ) : null}
        <Box
          position="absolute"
          inset="0"
          bgImage="linear-gradient(to top, rgb(0 0 0 / 0.65), rgb(0 0 0 / 0.1) 50%, transparent)"
        />
        <HStack
          position="absolute"
          insetX={big ? { base: '4', lg: '6' } : '4'}
          bottom={big ? { base: '4', lg: '6' } : '4'}
          gap="3"
          color="white"
          justify="space-between"
        >
          <Stack gap="0.5" minW="0">
            <Text
              fontWeight="bold"
              textShadow="0 1px 12px rgb(0 0 0 / 0.4)"
              fontSize={big ? { base: 'md', lg: '2xl' } : { base: 'md', md: 'md' }}
              lineHeight="1.2"
              lineClamp={2}
            >
              {name}
            </Text>
            {description ? (
              <Text
                fontSize="xs"
                color="whiteAlpha.800"
                lineClamp={big ? 2 : 1}
                hideBelow={big ? undefined : 'xl'}
              >
                {description}
              </Text>
            ) : null}
          </Stack>
          <Box
            className={styles.go}
            flexShrink={0}
            display="grid"
            placeItems="center"
            boxSize={big ? { base: '9', lg: '11' } : '9'}
            rounded="full"
            bg="white"
            color="gray.900"
          >
            <ArrowIcon size={big ? 18 : 15} />
          </Box>
        </HStack>
      </NextLink>
    </Box>
  );
}
