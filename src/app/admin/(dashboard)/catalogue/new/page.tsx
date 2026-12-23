import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { ProductCreate } from '@/features/admin-catalogue/ProductCreate';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('catalogue'))('newProduct') };
}

export default function Page() {
  return (
    <Screen permission="catalogue.edit">
      <ProductCreate />
    </Screen>
  );
}
