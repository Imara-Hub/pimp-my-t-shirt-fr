'use client';

import { useApolloClient } from '@apollo/client/react';
import { Button, Stack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
  ShopProductsDocument,
  type ProductCardFragment,
  type ShopProductsQueryVariables,
} from '@/graphql/generated/graphql';
import { ProductCard } from './ProductCard';
import { ProductGridFrame } from './ProductGrid';

/**
 * "Show more": the next pages of the same list (the API's cursor), added under the first page that
 * the server sent. Parent gives it a new `key` when the filters change, so it starts again.
 */
export function LoadMoreProducts({
  variables,
  endCursor,
  hasNextPage,
}: {
  variables: Omit<ShopProductsQueryVariables, 'after'>;
  endCursor: string | null;
  hasNextPage: boolean;
}) {
  const t = useTranslations('shop.catalogue');
  const client = useApolloClient();
  const [items, setItems] = useState<ProductCardFragment[]>([]);
  const [cursor, setCursor] = useState(endCursor);
  const [more, setMore] = useState(hasNextPage);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');

  const load = async () => {
    setState('loading');
    try {
      const { data } = await client.query({
        query: ShopProductsDocument,
        variables: { ...variables, after: cursor },
        fetchPolicy: 'no-cache',
      });
      const page = data!.products;
      // A product can move between pages while the buyer scrolls: never show it twice.
      setItems((old) => {
        const seen = new Set(old.map((p) => p.id));
        return [...old, ...page.edges.map((e) => e.node).filter((p) => !seen.has(p.id))];
      });
      setCursor(page.pageInfo.endCursor ?? null);
      setMore(page.pageInfo.hasNextPage);
      setState('idle');
    } catch {
      setState('failed');
    }
  };

  return (
    <Stack gap="8" mt={items.length ? { base: '6', md: '8' } : '0'}>
      {items.length ? (
        <ProductGridFrame>
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </ProductGridFrame>
      ) : null}
      {more ? (
        <Stack align="center" gap="2" mt={items.length ? '0' : { base: '8', md: '10' }}>
          {state === 'failed' ? (
            <Text role="alert" fontSize="sm" color="fg.error">
              {t('loadFailed')}
            </Text>
          ) : null}
          <Button
            rounded="full"
            px="10"
            h="12"
            fontWeight="bold"
            onClick={() => void load()}
            loading={state === 'loading'}
            loadingText={t('loadingMore')}
          >
            {t('loadMore')}
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}
