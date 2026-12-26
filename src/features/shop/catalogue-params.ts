import type {
  ColourFamily,
  ProductFilter,
  ProductSort,
  ShirtSize,
} from '@/graphql/generated/graphql';
import { COLOUR_FAMILIES } from '@/lib/colour-families';
import { SIZES } from '@/lib/sizes';

/** Products per page (first page and every "show more"). */
export const PAGE_SIZE = 24;

export const SORTS: readonly ProductSort[] = ['NEWEST', 'PRICE_LOW_HIGH', 'PRICE_HIGH_LOW', 'NAME'];

/** The catalogue's choices, as they are kept in the page address (shareable, back button works). */
export interface CatalogueParams {
  q: string;
  /** A category slug (the /products page only; a category page has its own). */
  category: string | null;
  sizes: ShirtSize[];
  colours: ColourFamily[];
  min: number | null;
  max: number | null;
  inStock: boolean;
  sort: ProductSort;
}

type Raw = Record<string, string | string[] | undefined>;

const all = (raw: Raw, key: string): string[] => {
  const v = raw[key];
  return v === undefined ? [] : Array.isArray(v) ? v : [v];
};
const one = (raw: Raw, key: string): string => all(raw, key)[0] ?? '';

/** A whole amount typed by the buyer ("25,000" or "25000"); anything else is no limit. */
function amount(text: string): number | null {
  const digits = text.replace(/[\s,]/g, '');
  if (!/^\d{1,9}$/.test(digits)) return null;
  return Number(digits);
}

/** Reads the address. Unknown or broken values are ignored, never an error page. */
export function parseCatalogueParams(raw: Raw): CatalogueParams {
  const sizes = SIZES.filter((s) => all(raw, 'size').includes(s));
  const colours = COLOUR_FAMILIES.filter((c) => all(raw, 'colour').includes(c));
  let min = amount(one(raw, 'min'));
  let max = amount(one(raw, 'max'));
  if (min !== null && max !== null && min > max) [min, max] = [max, min];
  const sort = one(raw, 'sort');
  const category = one(raw, 'category');
  return {
    q: one(raw, 'q').trim().slice(0, 100),
    category: /^[a-z0-9-]{1,80}$/.test(category) ? category : null,
    sizes,
    colours,
    min,
    max,
    inStock: one(raw, 'stock') === '1',
    sort: (SORTS as readonly string[]).includes(sort) ? (sort as ProductSort) : 'NEWEST',
  };
}

/** The address for these choices (defaults left out). `?` included unless empty. */
export function catalogueSearch(p: CatalogueParams): string {
  const s = new URLSearchParams();
  if (p.q) s.set('q', p.q);
  if (p.category) s.set('category', p.category);
  for (const size of p.sizes) s.append('size', size);
  for (const colour of p.colours) s.append('colour', colour);
  if (p.min !== null) s.set('min', String(p.min));
  if (p.max !== null) s.set('max', String(p.max));
  if (p.inStock) s.set('stock', '1');
  if (p.sort !== 'NEWEST') s.set('sort', p.sort);
  const text = s.toString();
  return text ? `?${text}` : '';
}

/** The API filter for these choices; `categoryId` from the category page or the chosen slug. */
export function catalogueFilter(p: CatalogueParams, categoryId: string | null): ProductFilter {
  return {
    ...(p.q ? { search: p.q } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(p.sizes.length ? { sizes: p.sizes } : {}),
    ...(p.colours.length ? { colours: p.colours } : {}),
    ...(p.min !== null ? { minPrice: p.min } : {}),
    ...(p.max !== null ? { maxPrice: p.max } : {}),
    ...(p.inStock ? { inStock: true } : {}),
  };
}

/** "Clear filters": the same list with only the search, category and sort kept. */
export function clearFiltersHref(p: CatalogueParams, basePath: string): string {
  return `${basePath}${catalogueSearch({
    ...p,
    sizes: [],
    colours: [],
    min: null,
    max: null,
    inStock: false,
  })}`;
}

/** How many filters are on (for the "Filters (3)" button); search, category and sort not counted. */
export function activeFilterCount(p: CatalogueParams): number {
  return (
    p.sizes.length +
    p.colours.length +
    (p.min !== null || p.max !== null ? 1 : 0) +
    (p.inStock ? 1 : 0)
  );
}

/** One chosen filter shown as a chip above the list, with the address that drops just it. */
export type FilterChip =
  | { kind: 'size'; value: ShirtSize; href: string }
  | { kind: 'colour'; value: ColourFamily; href: string }
  | { kind: 'price'; min: number | null; max: number | null; href: string }
  | { kind: 'stock'; href: string };

/** The chips for the chosen filters (not search, category or sort), each with its removal link. */
export function filterChips(p: CatalogueParams, basePath: string): FilterChip[] {
  const without = (next: Partial<CatalogueParams>) =>
    `${basePath}${catalogueSearch({ ...p, ...next })}`;
  return [
    ...p.sizes.map((value) => ({
      kind: 'size' as const,
      value,
      href: without({ sizes: p.sizes.filter((x) => x !== value) }),
    })),
    ...p.colours.map((value) => ({
      kind: 'colour' as const,
      value,
      href: without({ colours: p.colours.filter((x) => x !== value) }),
    })),
    ...(p.min !== null || p.max !== null
      ? [
          {
            kind: 'price' as const,
            min: p.min,
            max: p.max,
            href: without({ min: null, max: null }),
          },
        ]
      : []),
    ...(p.inStock ? [{ kind: 'stock' as const, href: without({ inStock: false }) }] : []),
  ];
}
