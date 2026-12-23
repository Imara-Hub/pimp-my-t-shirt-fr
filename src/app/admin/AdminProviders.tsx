'use client';

import type { ReactNode } from 'react';
import { AdminApolloProvider } from '@/features/admin-auth/admin-apollo';
import { SessionProvider } from '@/features/admin-auth/SessionProvider';
import { AdminBaseProvider } from '@/features/admin-shell/AdminBase';

export function AdminProviders({ base, children }: { base: string; children: ReactNode }) {
  return (
    <AdminBaseProvider base={base}>
      <SessionProvider>
        <AdminApolloProvider>{children}</AdminApolloProvider>
      </SessionProvider>
    </AdminBaseProvider>
  );
}
