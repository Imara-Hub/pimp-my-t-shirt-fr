import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { ADMIN_BASE_HEADER } from '@/lib/admin-path';
import { AdminProviders } from './AdminProviders';

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Only reachable through the secret path: src/proxy.ts rewrites it here and sets the header. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const base = (await headers()).get(ADMIN_BASE_HEADER);
  if (!base) notFound();
  return <AdminProviders base={base}>{children}</AdminProviders>;
}
