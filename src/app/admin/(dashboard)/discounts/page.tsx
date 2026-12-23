import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { DiscountsPage } from '@/features/admin-discounts/DiscountsPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('discounts'))('title') };
}

export default function Page() {
  return (
    <Screen permission="discounts.manage">
      <DiscountsPage />
    </Screen>
  );
}
