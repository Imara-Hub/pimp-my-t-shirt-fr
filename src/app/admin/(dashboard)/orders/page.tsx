import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { OrderList } from '@/features/admin-orders/OrderList';
import { ORDER_STATUSES } from '@/features/admin-orders/order-rules';
import { allowedParam, type SearchParams } from '@/lib/search-param';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('orders'))('title') };
}

/** `?status=CONFIRMED` opens the list with that filter (links from the dashboard home). */
export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const status = await allowedParam(searchParams, 'status', ORDER_STATUSES);
  return (
    <Screen permission="orders.view">
      <OrderList initialStatus={status} />
    </Screen>
  );
}
