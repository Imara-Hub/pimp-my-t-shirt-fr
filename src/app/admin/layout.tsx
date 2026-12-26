import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { ADMIN_BASE_HEADER, ADMIN_ROUTE } from '@/lib/admin-path';
import { AdminProviders } from './AdminProviders';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('admin.pwa');
  return {
    robots: { index: false, follow: false },
    applicationName: t('shortName'),
    appleWebApp: { capable: true, title: t('shortName'), statusBarStyle: 'default' },
    icons: { apple: '/admin-icons/apple-touch-icon.png' },
  };
}

export const viewport: Viewport = { themeColor: '#111111' };

/** Only reachable after the access check in src/proxy.ts, which sets the header. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const base = (await headers()).get(ADMIN_BASE_HEADER);
  if (!base) notFound();
  return (
    <>
      {/* With credentials: the manifest sits behind the same access cookie as the dashboard. */}
      <link
        rel="manifest"
        href={`${ADMIN_ROUTE}/manifest.webmanifest`}
        crossOrigin="use-credentials"
      />
      <AdminProviders base={base}>{children}</AdminProviders>
    </>
  );
}
