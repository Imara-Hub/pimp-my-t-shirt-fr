import type { InfoPageKey } from '@/graphql/generated/graphql';

/** Every info page the storefront has, in footer order (the API's InfoPageKey). */
export const INFO_PAGE_KEYS: readonly InfoPageKey[] = [
  'ABOUT',
  'DELIVERY',
  'RETURNS',
  'SIZE_GUIDE',
  'FAQ',
  'TERMS',
  'PRIVACY',
];

/** In the address: `/storefront/pages/size-guide`. */
export const pageSlug = (key: InfoPageKey): string => key.toLowerCase().replace('_', '-');

export const pageKeyOf = (slug: string): InfoPageKey | null =>
  INFO_PAGE_KEYS.find((k) => pageSlug(k) === slug) ?? null;
