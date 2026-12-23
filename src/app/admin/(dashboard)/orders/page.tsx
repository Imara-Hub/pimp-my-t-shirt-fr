import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { OrderList } from '@/features/admin-orders/OrderList';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('orders'))('title') };
}

export default function Page() {
  return (
    <Screen permission="orders.view">
      <OrderList />
    </Screen>
  );
}
