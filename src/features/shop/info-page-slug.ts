import type { InfoPageKey } from '@/graphql/generated/graphql';

const KEYS: readonly InfoPageKey[] = [
  'ABOUT',
  'DELIVERY',
  'RETURNS',
  'SIZE_GUIDE',
  'FAQ',
  'TERMS',
  'PRIVACY',
];

/** The address of an info page: SIZE_GUIDE is /pages/size-guide. */
export const infoPageSlug = (key: InfoPageKey): string => key.toLowerCase().replace(/_/g, '-');

/** The info page for an address, or null (unknown pages are a "not found"). */
export function infoPageKeyOf(slug: string): InfoPageKey | null {
  return KEYS.find((k) => infoPageSlug(k) === slug) ?? null;
}
