'use client';

import type { ReactNode } from 'react';
import type { Permission } from './permissions';
import { RequireRole } from './RequireRole';
import { rolesFor } from './screens';
import { useStaff } from './use-staff';

/** A dashboard page shown only to the roles with `permission` (the API is the real guard). */
export function Screen({ permission, children }: { permission: Permission; children: ReactNode }) {
  const staff = useStaff();
  return (
    <RequireRole role={staff.role} roles={rolesFor(permission)}>
      {children}
    </RequireRole>
  );
}
