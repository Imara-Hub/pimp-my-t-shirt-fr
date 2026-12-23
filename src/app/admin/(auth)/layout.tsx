import type { ReactNode } from 'react';
import { GuestOnly } from '@/features/admin-shell/gates';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <GuestOnly>{children}</GuestOnly>;
}
