import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { Screen } from '@/features/admin-shell/Screen';
import { StockPage } from '@/features/admin-stock/StockPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('stock'))('title') };
}

export default function Page() {
  return (
    <Screen permission="stock.manage">
      <Suspense>
        <StockPage />
      </Suspense>
    </Screen>
  );
}
