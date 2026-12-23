import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { ProductList } from '@/features/admin-catalogue/ProductList';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('catalogue'))('title') };
}

export default function Page() {
  return (
    <Screen permission="catalogue.view">
      <ProductList />
    </Screen>
  );
}
