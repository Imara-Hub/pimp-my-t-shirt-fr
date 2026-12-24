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
  /** Order list and page, status changes, courier, notes, money taken at handover. */
  'orders.view': ['MANAGER', 'ORDER_STAFF'],
  /** Cancel, restock a return, payment issues and refunds due. */
  'orders.manage': ['MANAGER'],
  /** Record refunds (OWNER only). */
  'orders.refund': [],
  /** Buyers and their orders. */
  'customers.view': ['MANAGER', 'ORDER_STAFF'],
  /** Shop settings and the logo (OWNER only). */
  'settings.manage': [],
  /** Delivery zones, read only. */
  'delivery.view': ['MANAGER', 'ORDER_STAFF'],
  /** Create and change delivery zones. */
  'delivery.manage': ['MANAGER'],
  /** Dashboard accounts (OWNER only). */
  'staff.manage': [],
  /** The audit log. */
  'audit.view': ['MANAGER'],
  /** The SMS and email outbox, and trying a failed message again. */
  'notifications.view': ['MANAGER'],
  /** TikTok live sessions: create, change, go live, end, results. */
  'live.manage': ['MANAGER'],
  /** Discount codes: create, change, switch off. */
  'discounts.manage': ['MANAGER'],
  /** Custom DTF orders, read only. */
  'customOrders.view': ['MANAGER', 'ORDER_STAFF', 'PRINT_OPERATOR'],
  /** Quote, reject and cancel custom orders. */
  'customOrders.manage': ['MANAGER'],
  /** Printing stages. */
  'customOrders.print': ['MANAGER', 'PRINT_OPERATOR'],
  /** Open the buyer's design (a signed link). */
  'customOrders.design': ['MANAGER', 'PRINT_OPERATOR'],
  /** Reports and CSV files (they show cost). */
  'reports.view': ['MANAGER'],
  /** What the storefront shows: banners, featured sections, info pages. */
  'content.manage': ['MANAGER'],
} as const satisfies Record<string, readonly StaffRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: StaffRole, permission: Permission): boolean {
  return role === 'OWNER' || (PERMISSIONS[permission] as readonly StaffRole[]).includes(role);
}
