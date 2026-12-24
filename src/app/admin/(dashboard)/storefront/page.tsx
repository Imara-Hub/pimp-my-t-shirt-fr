import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { StorefrontPage } from '@/features/admin-content/StorefrontPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('content'))('title') };
}

export default function Page() {
  return (
    <Screen permission="content.manage">
      <StorefrontPage />
    </Screen>
  );
}
