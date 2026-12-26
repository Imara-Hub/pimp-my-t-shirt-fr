import { describe, expect, it } from 'vitest';
import { fakeFormTexts as t } from '@/test/form-texts';
import { bannerState } from './banner-state';
import {
  bannerSchema,
  infoPageDefaults,
  infoPageSchema,
  isShopLink,
  moved,
  sectionSchema,
} from './content-forms';
import { pageKeyOf, pageSlug } from './info-pages';

const file = () => new File(['x'], 'banner.png', { type: 'image/png' });
const both = (sw = '', en = '') => ({ sw, en });
const banner = (extra: Record<string, unknown> = {}) => ({
  title: both('Ofa', 'Sale'),
  text: both(),
  buttonLabel: both(),
  link: '',
  sortOrder: '',
  active: true,
  startsAt: '',
  endsAt: '',
  image: file(),
  mobileImage: undefined,
  ...extra,
});
const issues = (r: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) => (r.error?.issues ?? []).map((i) => `${i.path.join('.')}: ${i.message}`);

describe('banner form (the same rules as the API)', () => {
  it('links: a shop path or https only', () => {
    for (const ok of [
      '/',
      '/products',
      '/products/classic-tee',
      '/l/AB12?x=1',
      'https://wa.me/255712345678',
    ])
      expect(isShopLink(ok), ok).toBe(true);
    for (const bad of [
      '//evil.example',
      '/\\evil',
      'javascript:alert(1)',
      'http://x.example',
      'products',
    ])
      expect(isShopLink(bad), bad).toBe(false);
  });

  it('a new banner needs its wide image; a saved one keeps it unless removed', () => {
    expect(issues(bannerSchema(t, false).safeParse(banner({ image: undefined })))).toEqual([
      'image: imageRequired',
    ]);
    expect(bannerSchema(t, true).safeParse(banner({ image: undefined })).success).toBe(true);
    expect(issues(bannerSchema(t, true).safeParse(banner({ image: null })))).toEqual([
      'image: imageRequired',
    ]);
  });

  it('a button needs a link; the end comes after the start; empty optional texts are null', () => {
    expect(
      issues(bannerSchema(t, true).safeParse(banner({ buttonLabel: both('Nunua', 'Buy') }))),
    ).toEqual(['link: linkForButton']);
    expect(
      issues(
        bannerSchema(t, true).safeParse(
          banner({ startsAt: '2026-12-25T10:00', endsAt: '2026-12-25T09:00' }),
        ),
      ),
    ).toEqual(['endsAt: endAfterStart']);
    const ok = bannerSchema(t, true).parse(
      banner({ link: ' /products ', startsAt: '2026-12-25T10:00' }),
    );
    expect(ok).toMatchObject({ text: null, buttonLabel: null, link: '/products', sortOrder: null });
    // Shop time (+03:00) to UTC.
    expect(ok.startsAt).toBe('2026-12-25T07:00:00.000Z');
  });

  it('what state each banner is in', () => {
    const now = new Date('2026-12-24T10:00:00Z');
    const b = { showing: false, active: true, startsAt: null, endsAt: null };
    expect(bannerState({ ...b, showing: true }, now)).toBe('SHOWING');
    expect(bannerState({ ...b, active: false }, now)).toBe('OFF');
    expect(bannerState({ ...b, startsAt: '2026-12-25T00:00:00Z' }, now)).toBe('SCHEDULED');
    expect(bannerState({ ...b, endsAt: '2026-12-23T00:00:00Z' }, now)).toBe('ENDED');
  });
});

describe('featured sections and info pages', () => {
  it('a section needs 1 to 24 products', () => {
    const s = { title: both('Mpya', 'New'), sortOrder: '', active: true };
    expect(issues(sectionSchema(t).safeParse({ ...s, productIds: [] }))).toEqual([
      'productIds: pickOne',
    ]);
    expect(
      issues(
        sectionSchema(t).safeParse({
          ...s,
          productIds: Array.from({ length: 25 }, (_, i) => `p${i}`),
        }),
      ),
    ).toEqual(['productIds: maxNumber 24']);
  });

  it('moving products keeps the others in place', () => {
    expect(moved(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moved(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
    expect(moved(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
  });

  it('a page section needs its text (typed once, sent for both languages); the heading is optional', () => {
    const page = {
      title: both('Kuhusu', 'About'),
      intro: both(),
      image: undefined,
      published: true,
    };
    expect(
      infoPageSchema(t).parse({ ...page, sections: [{ heading: both(), body: both('a', 'b') }] })
        .sections,
    ).toEqual([{ heading: null, body: { sw: 'a', en: 'a' } }]);
    expect(
      issues(
        infoPageSchema(t).safeParse({
          ...page,
          sections: [{ heading: both(), body: both('', 'b') }],
        }),
      ),
    ).toEqual(['sections.0.body.sw: required']);
  });

  it('review fix: a new page starts empty in both languages (no dashboard-language text in Swahili)', () => {
    expect(infoPageDefaults()).toMatchObject({
      title: { sw: '', en: '' },
      sections: [{ heading: { sw: '', en: '' }, body: { sw: '', en: '' } }],
      published: false,
    });
  });

  it('page addresses', () => {
    expect(pageSlug('SIZE_GUIDE')).toBe('size-guide');
    expect(pageKeyOf('size-guide')).toBe('SIZE_GUIDE');
    expect(pageKeyOf('home')).toBeNull();
  });
});
