import { describe, expect, it } from 'vitest';
import { can } from './permissions';
import { screensFor } from './screens';

describe('permissions (same as the API guards)', () => {
  it('only owners and managers edit the catalogue, see cost and change stock', () => {
    for (const p of ['catalogue.edit', 'money.cost', 'stock.manage'] as const) {
      expect(can('OWNER', p)).toBe(true);
      expect(can('MANAGER', p)).toBe(true);
      expect(can('ORDER_STAFF', p)).toBe(false);
      expect(can('PRINT_OPERATOR', p)).toBe(false);
    }
    expect(can('PRINT_OPERATOR', 'catalogue.view')).toBe(true);
  });

  it('the menu shows each role only its screens', () => {
    expect(screensFor('ORDER_STAFF').map((s) => s.key)).toEqual([
      'home',
      'catalogue',
      'categories',
    ]);
    expect(screensFor('MANAGER').map((s) => s.key)).toContain('stock');
  });
});
