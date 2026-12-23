'use client';

import { useCan } from '@/features/admin-shell/use-staff';

/** Whether this person may see the buyer's phone and email (the API's guard on those fields). */
export function useWithContact(): boolean {
  return useCan()('customers.view');
}
