import type { ReactNode } from 'react';
import { AdminShell } from '@/features/admin-shell/AdminShell';
import { StaffOnly } from '@/features/admin-shell/gates';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <StaffOnly>
      <AdminShell>{children}</AdminShell>
    </StaffOnly>
  );
}
