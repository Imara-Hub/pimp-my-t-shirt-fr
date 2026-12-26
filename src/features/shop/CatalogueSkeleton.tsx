import { Container, Skeleton, SkeletonText, Stack } from '@chakra-ui/react';
import { ProductGridFrame } from './ProductGrid';

/** While a product list loads: its shape, so nothing jumps when it arrives. */
export function CatalogueSkeleton() {
  return (
    <Container maxW="7xl" px={{ base: '4', md: '6' }} pt={{ base: '4', md: '6' }} aria-busy="true">
      <Stack gap="6">
        <Skeleton height="8" width="48" />
        <ProductGridFrame>
          {Array.from({ length: 8 }, (_, i) => (
            <Stack key={i} gap="2">
              <Skeleton aspectRatio="1" rounded="md" />
              <SkeletonText noOfLines={2} />
            </Stack>
          ))}
        </ProductGridFrame>
      </Stack>
    </Container>
  );
}
