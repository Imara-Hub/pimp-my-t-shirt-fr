import type { StaffRole } from '@/graphql/generated/graphql';

/**
 * What each role may do, the same as the API's guards (OWNER may do everything). The menu, the
 * page guards and the buttons read this table; the API checks every request anyway.
 */
export const PERMISSIONS = {
  /** Catalogue, read only (staff need it to process orders and prints). */
  'catalogue.view': ['MANAGER', 'ORDER_STAFF', 'PRINT_OPERATOR'],
  /** Categories, products, colours, photos, variants, prices. */
  'catalogue.edit': ['MANAGER'],
  /** Cost prices (never shown to other staff). */
  'money.cost': ['MANAGER'],
  /** Stock changes, history and the low-stock list. */
  'stock.manage': ['MANAGER'],
} as const satisfies Record<string, readonly StaffRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: StaffRole, permission: Permission): boolean {
  return role === 'OWNER' || (PERMISSIONS[permission] as readonly StaffRole[]).includes(role);
}
