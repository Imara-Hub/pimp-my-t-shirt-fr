import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { RefundsPage } from '@/features/admin-orders/RefundsPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('refunds'))('title') };
}

export default function Page() {
  return (
    <Screen permission="orders.manage">
      <RefundsPage />
    </Screen>
  );
}
