'use client';

import { RedirectTo } from '@/components/admin/RedirectTo';

/** The old "new product" page: the form now opens as a dialog on the product list. */
export function ProductCreate() {
  return <RedirectTo path="/catalogue?new=1" />;
}
