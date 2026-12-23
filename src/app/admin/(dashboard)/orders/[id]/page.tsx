import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { OrderPage } from '@/features/admin-orders/OrderPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('orders'))('order') };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Screen permission="orders.view">
      <OrderPage id={(await params).id} />
    </Screen>
  );
}
