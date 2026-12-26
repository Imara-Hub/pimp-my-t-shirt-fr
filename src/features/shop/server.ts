import type { TypedDocumentNode } from '@apollo/client';
import { cache } from 'react';
import { ShopLayoutDocument } from '@/graphql/generated/graphql';
import { getClient } from '@/lib/apollo/server';

/**
 * A public read for a shop page, always fresh (a product switched to draft disappears at once).
 * A GraphQL error throws, so the page shows its error screen instead of half a page.
 */
export async function shopQuery<TData, TVariables extends Record<string, unknown>>(
  query: TypedDocumentNode<TData, TVariables>,
  variables?: TVariables,
): Promise<TData> {
  const { data } = await getClient().query({
    query,
    variables: variables as TVariables,
    fetchPolicy: 'no-cache',
    context: { fetchOptions: { cache: 'no-store' } },
  });
  if (!data) throw new Error('The shop API returned no data');
  return data as TData;
}

/** Shop name, logo, contacts, categories and info pages: once per request (layout and pages). */
export const getShopLayout = cache(() => shopQuery(ShopLayoutDocument));
