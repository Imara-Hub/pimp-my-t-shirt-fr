import { z } from 'zod';
import type { ImageChange } from '@/features/admin-uploads/image-change';
import type { InfoPageFieldsFragment } from '@/graphql/generated/graphql';
import type { FormTexts } from '@/lib/form/texts';
import {
  asLocalizedInput,
  zLocalized,
  zOptionalLocalized,
  zOptionalWhole,
  zShopDateTime,
} from '@/lib/form/zod';

/** The same rule as the API: a shop path ("/products/x", never "//") or an https link. */
const SHOP_PATH = /^\/(?![/\\])[\w\-./?=&%#~+]*$/;
const HTTPS_LINK = /^https:\/\/[^\s/$.?#][^\s]*$/i;
export const isShopLink = (v: string): boolean => SHOP_PATH.test(v) || HTTPS_LINK.test(v);

export const MAX_SECTION_PRODUCTS = 24;
export const MAX_PAGE_SECTIONS = 40;

const zImageChange = z.custom<ImageChange>(
  (v) => v === undefined || v === null || v instanceof File,
);

/** A banner. A new banner needs its wide image; the phone image is optional. */
export const bannerSchema = (t: FormTexts, hasImage: boolean) =>
  z
    .object({
      title: zLocalized(t, 80),
      text: zOptionalLocalized(t, 200),
      buttonLabel: zOptionalLocalized(t, 30),
      link: z
        .string()
        .trim()
        .max(300, t.tooLong)
        .refine((v) => v === '' || isShopLink(v), t.shopLink)
        .transform((v) => v || null),
      sortOrder: zOptionalWhole(t, { max: 10_000 }),
      active: z.boolean(),
      startsAt: zShopDateTime,
      endsAt: zShopDateTime,
      image: zImageChange,
      mobileImage: zImageChange,
    })
    .superRefine((v, ctx) => {
      if (v.buttonLabel && !v.link) {
        ctx.addIssue({ code: 'custom', path: ['link'], message: t.linkForButton });
      }
      if (v.startsAt && v.endsAt && v.endsAt <= v.startsAt) {
        ctx.addIssue({ code: 'custom', path: ['endsAt'], message: t.endAfterStart });
      }
      if (!(v.image instanceof File) && (!hasImage || v.image === null)) {
        ctx.addIssue({ code: 'custom', path: ['image'], message: t.imageRequired });
      }
    });

/** A featured products section: a title and 1 to 24 products in order. */
export const sectionSchema = (t: FormTexts) =>
  z.object({
    title: zLocalized(t, 60),
    productIds: z
      .array(z.string())
      .min(1, t.pickOne)
      .max(MAX_SECTION_PRODUCTS, t.maxNumber(MAX_SECTION_PRODUCTS)),
    sortOrder: zOptionalWhole(t, { max: 10_000 }),
    active: z.boolean(),
  });

/** An info page: plain text sections (blank lines make paragraphs), an optional image. */
export const infoPageSchema = (t: FormTexts) =>
  z.object({
    title: zLocalized(t, 80),
    intro: zOptionalLocalized(t, 500),
    sections: z
      .array(
        z.object({
          heading: zOptionalLocalized(t, 120),
          body: zLocalized(t, 5000),
        }),
      )
      .max(MAX_PAGE_SECTIONS, t.maxNumber(MAX_PAGE_SECTIONS)),
    image: zImageChange,
    published: z.boolean(),
  });

/** The editor's starting values: the saved page, or an empty one with one section to fill in. */
export const infoPageDefaults = (page?: InfoPageFieldsFragment) => ({
  title: asLocalizedInput(page?.title),
  intro: asLocalizedInput(page?.intro),
  sections: page?.sections.map((s) => ({
    heading: asLocalizedInput(s.heading),
    body: asLocalizedInput(s.body),
  })) ?? [{ heading: asLocalizedInput(), body: asLocalizedInput() }],
  image: undefined,
  published: page?.published ?? false,
});

/** Moves one item of a list up (-1) or down (+1); the list is left as it is at an end. */
export function moved<T>(list: readonly T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  if (to < 0 || to >= list.length) return [...list];
  const copy = [...list];
  [copy[index], copy[to]] = [copy[to]!, copy[index]!];
  return copy;
}
