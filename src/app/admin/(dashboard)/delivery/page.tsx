import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { DeliveryZonesPage } from '@/features/admin-delivery/DeliveryZonesPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('delivery'))('title') };
}

export default function Page() {
  return (
    <Screen permission="delivery.view">
      <DeliveryZonesPage />
    </Screen>
  );
}
