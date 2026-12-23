'use client';

import { Box } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { EmptyText } from './EmptyText';
import { LoadMore } from './LoadMore';
import { QueryState } from './QueryState';

interface Connection<N> {
  edges: readonly { node: N }[];
  pageInfo: { hasNextPage: boolean; endCursor?: string | null };
}

/**
 * A cursor-paged list: loading or the error, a text when it is empty, then the items and
 * "load more" (the next page is added to the same list by the cache).
 */
export function PagedList<N>({
  connection,
  error,
  onRetry,
  empty,
  onMore,
  children,
}: {
  connection: Connection<N> | undefined;
  error: unknown;
  onRetry: () => void;
  empty: string;
  onMore: (after: string) => Promise<unknown>;
  children: (nodes: N[]) => ReactNode;
}) {
  if (!connection) return <QueryState error={error} onRetry={onRetry} />;
  if (connection.edges.length === 0) return <EmptyText>{empty}</EmptyText>;
  return (
    <Box>
      {children(connection.edges.map((e) => e.node))}
      <LoadMore pageInfo={connection.pageInfo} onMore={onMore} />
    </Box>
  );
}
