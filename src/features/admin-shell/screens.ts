import type { StaffRole } from '@/graphql/generated/graphql';

export const ALL_ROLES: readonly StaffRole[] = [
  'OWNER',
  'MANAGER',
  'ORDER_STAFF',
  'PRINT_OPERATOR',
];

/** A dashboard screen: its path under the dashboard, menu label key, and who may open it. */
export interface AdminScreen {
  key: 'home';
  path: string;
  roles: readonly StaffRole[];
}

/**
 * Every dashboard screen and its roles, the same as the API's guards (the API has the last word).
 * The menu and the page guard both read this list. Later features add their screens here.
 */
export const ADMIN_SCREENS: readonly AdminScreen[] = [{ key: 'home', path: '/', roles: ALL_ROLES }];

/** OWNER may open everything (as in the API). */
export function canOpen(role: StaffRole, roles: readonly StaffRole[]): boolean {
  return role === 'OWNER' || roles.includes(role);
}

export function screensFor(role: StaffRole): AdminScreen[] {
  return ADMIN_SCREENS.filter((s) => canOpen(role, s.roles));
}
