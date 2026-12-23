import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { CategoriesPage } from '@/features/admin-catalogue/CategoriesPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('catalogue.categories'))('title') };
}

export default function Page() {
  return (
    <Screen permission="catalogue.view">
      <CategoriesPage />
    </Screen>
  );
}
