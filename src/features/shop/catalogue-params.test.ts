import { describe, expect, it } from 'vitest';
import {
  activeFilterCount,
  catalogueFilter,
  catalogueSearch,
  clearFiltersHref,
  parseCatalogueParams,
} from './catalogue-params';

describe('catalogue address', () => {
  it('reads every choice', () => {
    const p = parseCatalogueParams({
      q: ' simba ',
      size: ['XL', 'S'],
      colour: 'BLACK',
      min: '10,000',
      max: '40000',
      stock: '1',
      sort: 'PRICE_LOW_HIGH',
      category: 'printed',
    });
    expect(p).toEqual({
      q: 'simba',
      category: 'printed',
      sizes: ['S', 'XL'],
      colours: ['BLACK'],
      min: 10_000,
      max: 40_000,
      inStock: true,
      sort: 'PRICE_LOW_HIGH',
    });
    expect(activeFilterCount(p)).toBe(5);
  });

  it('ignores unknown and broken values instead of failing', () => {
    const p = parseCatalogueParams({
      size: ['XS', '4XL'],
      colour: 'TEAL',
      min: '-5',
      max: 'lots',
      sort: 'CHEAPEST',
      stock: 'yes',
      category: '../etc',
    });
    expect(p).toEqual({
      q: '',
      category: null,
      sizes: [],
      colours: [],
      min: null,
      max: null,
      inStock: false,
      sort: 'NEWEST',
    });
    expect(activeFilterCount(p)).toBe(0);
  });

  it('puts a price range typed backwards the right way round', () => {
    const p = parseCatalogueParams({ min: '50000', max: '20000' });
    expect([p.min, p.max]).toEqual([20_000, 50_000]);
  });

  it('writes the address back without the defaults', () => {
    expect(catalogueSearch(parseCatalogueParams({}))).toBe('');
    expect(
      catalogueSearch(parseCatalogueParams({ size: ['L', 'M'], sort: 'NAME', q: 'kitenge' })),
    ).toBe('?q=kitenge&size=M&size=L&sort=NAME');
  });

  it('sends only the filters that are on to the API', () => {
    expect(catalogueFilter(parseCatalogueParams({}), null)).toEqual({});
    expect(
      catalogueFilter(parseCatalogueParams({ colour: 'RED', min: '5000', stock: '1' }), 'cat1'),
    ).toEqual({ categoryId: 'cat1', colours: ['RED'], minPrice: 5000, inStock: true });
  });
});

describe('clear filters', () => {
  it('keeps the search, the category and the sort, and drops every filter', () => {
    const p = parseCatalogueParams({
      q: 'simba',
      category: 'oversized',
      size: ['M', 'L'],
      colour: 'BLACK',
      min: '1000',
      stock: '1',
      sort: 'NAME',
    });
    expect(clearFiltersHref(p, '/products')).toBe('/products?q=simba&category=oversized&sort=NAME');
  });
});
