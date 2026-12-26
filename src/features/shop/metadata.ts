import type { Metadata } from 'next';
import { LOCALES } from '@/i18n/locales';
import { shopHref } from '@/lib/shop-path';
import { SITE_URL } from '@/lib/site-url';

/**
 * A shop page's search and share details: its own address, the same page in the other language,
 * and a picture for link previews (TikTok, WhatsApp...).
 */
export function shopMetadata({
  locale,
  path,
  title,
  description,
  image,
}: {
  locale: string;
  /** The page's path without the language: '' for home, '/products/classic-tee'. */
  path: string;
  title?: string;
  description?: string | null;
  image?: { url: string; width?: number; height?: number; alt?: string } | null;
}): Metadata {
  const url = `${SITE_URL}${shopHref(locale, path)}`;
  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    alternates: {
      canonical: url,
      languages: Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}${shopHref(l, path)}`])),
    },
    openGraph: {
      type: 'website',
      url,
      locale: locale === 'en' ? 'en_TZ' : 'sw_TZ',
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      ...(image ? { images: [image] } : {}),
    },
    twitter: { card: image ? 'summary_large_image' : 'summary' },
  };
}
