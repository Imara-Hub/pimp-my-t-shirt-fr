'use client';

import { ApolloClient, ApolloLink, HttpLink } from '@apollo/client';
import { SetContextLink } from '@apollo/client/link/context';
import { ErrorLink } from '@apollo/client/link/error';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { ApolloProvider } from '@apollo/client/react';
import { useState, type ReactNode } from 'react';
import { from, switchMap, throwError } from 'rxjs';
import { makeAdminCache } from '@/lib/apollo/admin-cache';
import { GRAPHQL_URL } from '@/lib/env';
import { useSessionManager } from './SessionProvider';
import type { SessionManager } from './session';

type TokenSource = Pick<SessionManager, 'getAccessToken' | 'refresh'>;

/**
 * Dashboard requests: each carries the access token; one that comes back TOKEN_EXPIRED (the token
 * ran out on the way) refreshes and is sent again once. Never sends the refresh cookie.
 */
export function makeAdminLink(session: TokenSource, terminal: ApolloLink): ApolloLink {
  const auth = new SetContextLink(async (prev) => {
    const token = await session.getAccessToken();
    return token ? { headers: { ...prev.headers, authorization: `Bearer ${token}` } } : {};
  });
  const retry = new ErrorLink(({ error, operation, forward }) => {
    if (!CombinedGraphQLErrors.is(error)) return;
    const expired = error.errors.some((e) => e.extensions?.code === 'TOKEN_EXPIRED');
    if (!expired || operation.getContext().authRetried) return;
    operation.setContext({ authRetried: true });
    return from(session.refresh()).pipe(
      switchMap((token) => (token ? forward(operation) : throwError(() => error))),
    );
  });
  return ApolloLink.from([retry, auth, terminal]);
}

/** Apollo for the dashboard, inside <SessionProvider>. */
export function AdminApolloProvider({ children }: { children: ReactNode }) {
  const session = useSessionManager();
  const [client] = useState(
    () =>
      new ApolloClient({
        cache: makeAdminCache(),
        link: makeAdminLink(session, new HttpLink({ uri: GRAPHQL_URL })),
        // Coming back to a screen shows what is cached at once, then the API's latest.
        defaultOptions: { watchQuery: { fetchPolicy: 'cache-and-network' } },
      }),
  );
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
