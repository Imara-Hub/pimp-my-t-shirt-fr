import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { ProductPage } from '@/features/admin-catalogue/ProductPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('catalogue'))('product') };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Screen permission="catalogue.view">
      <ProductPage id={(await params).id} />
    </Screen>
  );
}
