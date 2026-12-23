import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { CustomOrdersPage } from '@/features/admin-custom/CustomOrdersPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('custom'))('title') };
}

export default function Page() {
  return (
    <Screen permission="customOrders.view">
      <CustomOrdersPage />
    </Screen>
  );
}
