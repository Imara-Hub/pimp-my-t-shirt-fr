import type { ReactNode } from 'react';
import { AdminShell } from '@/features/admin-shell/AdminShell';
import { SignedInOnly } from '@/features/admin-shell/gates';

/** Pages a logged-in person may open even while a temporary password must still be replaced. */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <SignedInOnly>
      <AdminShell>{children}</AdminShell>
    </SignedInOnly>
  );
}
