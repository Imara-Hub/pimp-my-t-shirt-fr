'use client';

import type { ReactNode } from 'react';
import { AppToaster } from '@/components/Toaster';
import { AdminApolloProvider } from '@/features/admin-auth/admin-apollo';
import { SessionProvider } from '@/features/admin-auth/SessionProvider';
import { AdminBaseProvider } from '@/features/admin-shell/AdminBase';

export function AdminProviders({ base, children }: { base: string; children: ReactNode }) {
  return (
    <AdminBaseProvider base={base}>
      <SessionProvider>
        <AdminApolloProvider>
          {children}
          <AppToaster />
        </AdminApolloProvider>
      </SessionProvider>
    </AdminBaseProvider>
  );
}
