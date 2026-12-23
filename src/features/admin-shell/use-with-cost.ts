'use client';

import { useCan } from '@/features/admin-shell/use-staff';

/** Cost prices (products, order lines) are asked for only by OWNER and MANAGER (the API refuses them to others). */
export function useWithCost(): boolean {
  return useCan()('money.cost');
}
