import type { ShopLayoutQuery } from '@/graphql/generated/graphql';
import { pickText } from '@/lib/pick-text';
import { shopHref } from '@/lib/shop-path';
import { infoPageSlug } from './info-page-slug';

export interface NavLink {
  href: string;
  label: string;
}

/** The shop's links (header, phone menu, footer): categories and the published help pages. */
export function navLinks(
  layout: Pick<ShopLayoutQuery, 'categories' | 'infoPages'>,
  locale: string,
): { categories: NavLink[]; help: NavLink[] } {
  return {
    categories: layout.categories.map((c) => ({
      href: shopHref(locale, `/c/${c.slug}`),
      label: pickText(c.name, locale),
    })),
    help: layout.infoPages.map((p) => ({
      href: shopHref(locale, `/pages/${infoPageSlug(p.key)}`),
      label: pickText(p.title, locale),
    })),
  };
}
