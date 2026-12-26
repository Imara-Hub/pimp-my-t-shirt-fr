import { Box, Grid } from '@chakra-ui/react';
import type { ProductCardFragment } from '@/graphql/generated/graphql';
import { ProductCard } from './ProductCard';
import { NO_SCROLLBAR } from './scroll';

/** A row of products: swipe sideways on a phone, a grid of 4 columns on wider screens. */
export function ProductRow({
  products,
  isNew = false,
}: {
  products: ProductCardFragment[];
  /** The new arrivals row: every card gets a "New" tag. */
  isNew?: boolean;
}) {
  return (
    <Grid
      gridAutoFlow={{ base: 'column', md: 'row' }}
      gridAutoColumns={{ base: '62%', sm: '36%' }}
      templateColumns={{ md: 'repeat(4, minmax(0, 1fr))' }}
      gap={{ base: '4', md: '6' }}
      rowGap={{ md: '10' }}
      overflowX={{ base: 'auto', md: 'visible' }}
      scrollSnapType="x mandatory"
      mx={{ base: '-4', md: '0' }}
      px={{ base: '4', md: '0' }}
      scrollPaddingInline="4"
      pb={{ base: '2', md: '0' }}
      css={NO_SCROLLBAR}
    >
      {products.map((p) => (
        <Box key={p.id} scrollSnapAlign="start" minW="0">
          <ProductCard product={p} isNew={isNew} />
        </Box>
      ))}
    </Grid>
  );
}
