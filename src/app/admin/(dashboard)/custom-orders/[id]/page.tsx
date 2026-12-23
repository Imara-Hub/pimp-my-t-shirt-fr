import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { CustomOrderPage } from '@/features/admin-custom/CustomOrderPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('custom'))('order') };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Screen permission="customOrders.view">
      <CustomOrderPage id={(await params).id} />
    </Screen>
  );
}
