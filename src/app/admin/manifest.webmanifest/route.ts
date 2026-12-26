import { getTranslations } from 'next-intl/server';
import { ADMIN_ROUTE } from '@/lib/admin-path';

/**
 * The dashboard as an installable app. Behind the same access check as every dashboard page (the
 * layout links it with credentials, so the browser sends the access cookie); the icons are public
 * files under /admin-icons.
 */
export async function GET() {
  const t = await getTranslations('admin.pwa');
  const manifest = {
    id: ADMIN_ROUTE,
    name: t('name'),
    short_name: t('shortName'),
    description: t('description'),
    start_url: ADMIN_ROUTE,
    scope: ADMIN_ROUTE,
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#111111',
    icons: [
      { src: '/admin-icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/admin-icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/admin-icons/maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
  return Response.json(manifest, {
    headers: { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'private, no-cache' },
  });
}
