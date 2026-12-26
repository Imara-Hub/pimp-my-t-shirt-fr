import type { MetadataRoute } from 'next';
import { ShopSitemapDocument, type ShopSitemapQuery } from '@/graphql/generated/graphql';
import { infoPageSlug } from '@/features/shop/info-page-slug';
import { getShopLayout, shopQuery } from '@/features/shop/server';
import { LOCALES } from '@/i18n/locales';
import { shopHref } from '@/lib/shop-path';
import { SITE_URL } from '@/lib/site-url';

/** Built on each request (always the published products). Never lists the dashboard. */
export const dynamic = 'force-dynamic';

/** Every shop page in both languages: home, all products, categories, products, info pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { categories, infoPages } = await getShopLayout();
  const slugs: string[] = [];
  let after: string | null = null;
  // At most 50 pages of 100: far more than the shop sells.
  for (let i = 0; i < 50; i++) {
    const { products }: ShopSitemapQuery = await shopQuery(ShopSitemapDocument, { after });
    slugs.push(...products.edges.map((e) => e.node.slug));
    if (!products.pageInfo.hasNextPage) break;
    after = products.pageInfo.endCursor ?? null;
  }
  const paths = [
    '',
    '/products',
    ...categories.map((c) => `/c/${c.slug}`),
    ...slugs.map((s) => `/products/${s}`),
    ...infoPages.map((p) => `/pages/${infoPageSlug(p.key)}`),
  ];
  return paths.map((path) => ({
    url: `${SITE_URL}${shopHref('sw', path)}`,
    alternates: {
      languages: Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}${shopHref(l, path)}`])),
    },
  }));
}
