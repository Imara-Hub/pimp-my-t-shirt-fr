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
      'orders',
      'customers',
      'customOrders',
      'catalogue',
      'categories',
      'delivery',
    ]);
    expect(screensFor('PRINT_OPERATOR').map((s) => s.key)).toEqual([
      'home',
      'customOrders',
      'catalogue',
      'categories',
    ]);
    expect(screensFor('MANAGER').map((s) => s.key)).toEqual(
      expect.arrayContaining(['refunds', 'stock', 'delivery', 'outbox', 'audit']),
    );
    expect(screensFor('MANAGER').map((s) => s.key)).not.toContain('settings');
    expect(screensFor('MANAGER').map((s) => s.key)).not.toContain('staff');
    expect(screensFor('OWNER').map((s) => s.key)).toEqual(
      expect.arrayContaining(['settings', 'staff']),
    );
  });

  it('only the owner records refunds; only managers cancel', () => {
    expect(can('OWNER', 'orders.refund')).toBe(true);
    expect(can('MANAGER', 'orders.refund')).toBe(false);
    expect(can('MANAGER', 'orders.manage')).toBe(true);
    expect(can('ORDER_STAFF', 'orders.manage')).toBe(false);
    expect(can('PRINT_OPERATOR', 'orders.view')).toBe(false);
  });

  it('shop content (banners, sections, info pages) is for owners and managers only', () => {
    expect(can('MANAGER', 'content.manage')).toBe(true);
    expect(can('ORDER_STAFF', 'content.manage')).toBe(false);
    expect(can('PRINT_OPERATOR', 'content.manage')).toBe(false);
    expect(screensFor('MANAGER').map((s) => s.key)).toContain('storefront');
    expect(screensFor('ORDER_STAFF').map((s) => s.key)).not.toContain('storefront');
  });

  it('reports (with cost) are for owners and managers only', () => {
    expect(can('OWNER', 'reports.view')).toBe(true);
    expect(can('MANAGER', 'reports.view')).toBe(true);
    expect(can('ORDER_STAFF', 'reports.view')).toBe(false);
    expect(can('PRINT_OPERATOR', 'reports.view')).toBe(false);
  });

  it('custom orders: print operators print and open designs; order staff only read', () => {
    expect(can('PRINT_OPERATOR', 'customOrders.print')).toBe(true);
    expect(can('PRINT_OPERATOR', 'customOrders.design')).toBe(true);
    expect(can('PRINT_OPERATOR', 'customOrders.manage')).toBe(false);
    // The buyer's phone and email are not for print operators (API field guard).
    expect(can('PRINT_OPERATOR', 'customers.view')).toBe(false);
    expect(can('ORDER_STAFF', 'customOrders.view')).toBe(true);
    expect(can('ORDER_STAFF', 'customOrders.design')).toBe(false);
    expect(can('ORDER_STAFF', 'customOrders.print')).toBe(false);
  });
});
