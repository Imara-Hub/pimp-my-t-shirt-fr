'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAdminHref } from '@/features/admin-shell/AdminBase';

/** An old page address that now lives elsewhere (e.g. `/catalogue/new` -> the list's dialog). */
export function RedirectTo({ path }: { path: string }) {
  const router = useRouter();
  const href = useAdminHref();
  useEffect(() => {
    router.replace(href(path));
  }, [router, href, path]);
  return null;
}
