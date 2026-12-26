'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useState } from 'react';

/**
 * A list page's "add" dialog that a link can open: `?new=1` (the dashboard home's shortcuts and the
 * old `/new` pages lead here). Closing removes the parameter, so a reload does not reopen it.
 */
export function useNewDialog(): [boolean, (open: boolean) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(params.get('new') === '1');
  const set = useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next && params.get('new')) router.replace(pathname);
    },
    [params, router, pathname],
  );
  return [open, set];
}
