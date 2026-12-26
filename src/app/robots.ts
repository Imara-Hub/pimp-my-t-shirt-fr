import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-url';

/** Search engines may read the whole shop. The dashboard's secret path is never named here. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
