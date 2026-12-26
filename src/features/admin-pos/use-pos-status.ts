'use client';

import { useQuery } from '@apollo/client/react';
import { useCan } from '@/features/admin-shell/use-staff';
import {
  PosSyncStatusDocument,
  type PosSyncStatusFieldsFragment,
} from '@/graphql/generated/graphql';

/**
 * The POS link's status for Owners and Managers (the API refuses it to other staff; they change
 * nothing it covers). Null while loading, for other staff, or when it cannot be read.
 */
export function usePosStatus(options: { poll?: boolean } = {}): PosSyncStatusFieldsFragment | null {
  const can = useCan();
  const allowed = can('catalogue.edit');
  const { data } = useQuery(PosSyncStatusDocument, {
    skip: !allowed,
    pollInterval: options.poll ? 30_000 : undefined,
  });
  return data?.posSyncStatus ?? null;
}

/** True when products, prices and stock come from the POS (no products are made here then). */
export function usePosConnected(): boolean {
  return usePosStatus()?.connected ?? false;
}
