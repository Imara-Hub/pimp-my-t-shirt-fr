'use client';

import { HttpLink } from '@apollo/client';
import {
  ApolloClient,
  ApolloNextAppProvider,
  InMemoryCache,
} from '@apollo/client-integration-nextjs';
import type { ReactNode } from 'react';
import { GRAPHQL_URL } from '@/lib/env';

/** Apollo for client components (also server-rendered on the first request). */
function makeClient() {
  return new ApolloClient({
    cache: new InMemoryCache(),
    // Must be absolute: relative URLs do not work during server rendering.
    link: new HttpLink({ uri: GRAPHQL_URL }),
  });
}

export function ApolloWrapper({ children }: { children: ReactNode }) {
  return <ApolloNextAppProvider makeClient={makeClient}>{children}</ApolloNextAppProvider>;
}
