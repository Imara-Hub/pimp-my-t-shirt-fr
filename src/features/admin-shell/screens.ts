import type { StaffRole } from '@/graphql/generated/graphql';
import { can, PERMISSIONS, type Permission } from './permissions';

export const ALL_ROLES: readonly StaffRole[] = [
  'OWNER',
  'MANAGER',
  'ORDER_STAFF',
  'PRINT_OPERATOR',
];

/** A menu entry: its path under the dashboard, label key (`admin.nav.<key>`) and permission. */
export interface AdminScreen {
  key:
    | 'home'
    | 'orders'
    | 'customers'
    | 'customOrders'
    | 'refunds'
    | 'catalogue'
    | 'categories'
    | 'storefront'
    | 'stock'
    | 'live'
    | 'discounts'
    | 'reports'
    | 'delivery'
    | 'outbox'
    | 'audit'
    | 'staff'
    | 'settings';
  path: string;
  /** Null: every logged-in staff member. */
  permission: Permission | null;
}

/** The dashboard menu, in order. Later features add their screens here. */
export const ADMIN_SCREENS: readonly AdminScreen[] = [
  { key: 'home', path: '/', permission: null },
  { key: 'orders', path: '/orders', permission: 'orders.view' },
  { key: 'customers', path: '/customers', permission: 'customers.view' },
  { key: 'customOrders', path: '/custom-orders', permission: 'customOrders.view' },
  { key: 'refunds', path: '/refunds', permission: 'orders.manage' },
  { key: 'catalogue', path: '/catalogue', permission: 'catalogue.view' },
  { key: 'categories', path: '/categories', permission: 'catalogue.view' },
  { key: 'storefront', path: '/storefront', permission: 'content.manage' },
  { key: 'stock', path: '/stock', permission: 'stock.manage' },
  { key: 'live', path: '/live', permission: 'live.manage' },
  { key: 'discounts', path: '/discounts', permission: 'discounts.manage' },
  { key: 'reports', path: '/reports', permission: 'reports.view' },
  { key: 'delivery', path: '/delivery', permission: 'delivery.view' },
  { key: 'outbox', path: '/notifications', permission: 'notifications.view' },
  { key: 'audit', path: '/audit', permission: 'audit.view' },
  { key: 'staff', path: '/staff', permission: 'staff.manage' },
  { key: 'settings', path: '/settings', permission: 'settings.manage' },
];

/** OWNER may open everything (as in the API). */
export function canOpen(role: StaffRole, roles: readonly StaffRole[]): boolean {
  return role === 'OWNER' || roles.includes(role);
}

export function rolesFor(permission: Permission | null): readonly StaffRole[] {
  return permission ? PERMISSIONS[permission] : ALL_ROLES;
}

export function screensFor(role: StaffRole): AdminScreen[] {
  return ADMIN_SCREENS.filter((s) => s.permission === null || can(role, s.permission));
}
