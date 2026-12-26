import { SimpleGrid } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import type { ProductCardFragment } from '@/graphql/generated/graphql';
import { ProductCard } from './ProductCard';

/** The grid every product list uses (2 columns on phones, 3 on tablets, 4 on wide screens). */
const GRID_COLUMNS = { base: 2, md: 3, xl: 4 };
const GRID_GAP = { base: '3', md: '6' };

export function ProductGridFrame({ children }: { children: ReactNode }) {
  return (
    <SimpleGrid columns={GRID_COLUMNS} columnGap={GRID_GAP} rowGap={{ base: '6', md: '8' }}>
      {children}
    </SimpleGrid>
  );
}

/** Cards in the shop grid; the first `priority` photos load first (the top of the page). */
export function ProductGrid({
  products,
  priority = 0,
}: {
  products: ProductCardFragment[];
  priority?: number;
}) {
  return (
    <ProductGridFrame>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < priority} />
      ))}
    </ProductGridFrame>
  );
}
