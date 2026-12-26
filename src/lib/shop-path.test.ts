import { describe, expect, it } from 'vitest';
import { shopHref, shopRouteFor, switchLocalePath } from './shop-path';

describe('shopRouteFor (the proxy)', () => {
  it('a path with a language is a shop page in that language', () => {
    expect(shopRouteFor('/sw', undefined)).toEqual({ kind: 'shop', locale: 'sw' });
    expect(shopRouteFor('/en/products/tee', 'sw')).toEqual({ kind: 'shop', locale: 'en' });
  });

  it('adds the saved language, else Swahili', () => {
    expect(shopRouteFor('/', undefined)).toEqual({ kind: 'redirect', to: '/sw' });
    expect(shopRouteFor('/', 'en')).toEqual({ kind: 'redirect', to: '/en' });
    expect(shopRouteFor('/products/tee', 'xx')).toEqual({
      kind: 'redirect',
      to: '/sw/products/tee',
    });
  });

  it('a path that only starts like a language is not one', () => {
    expect(shopRouteFor('/swahili', undefined)).toEqual({ kind: 'redirect', to: '/sw/swahili' });
  });

  it('leaves the sitemap, robots file and the not-found page alone', () => {
    expect(shopRouteFor('/sitemap.xml', undefined)).toEqual({ kind: 'pass' });
    expect(shopRouteFor('/robots.txt', undefined)).toEqual({ kind: 'pass' });
    expect(shopRouteFor('/__not-found', undefined)).toEqual({ kind: 'pass' });
  });
});

describe('shop links', () => {
  it('builds links in a language', () => {
    expect(shopHref('sw')).toBe('/sw');
    expect(shopHref('en', '/')).toBe('/en');
    expect(shopHref('en', '/products')).toBe('/en/products');
  });

  it('switches the language and keeps the page and its filters', () => {
    expect(switchLocalePath('/sw/products', '?size=L', 'en')).toBe('/en/products?size=L');
    expect(switchLocalePath('/en', '', 'sw')).toBe('/sw');
    expect(switchLocalePath('/sw/c/swali', '', 'en')).toBe('/en/c/swali');
  });
});
