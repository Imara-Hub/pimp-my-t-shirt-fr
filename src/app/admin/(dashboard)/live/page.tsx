import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { LiveSessionsPage } from '@/features/admin-live/LiveSessionsPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('live'))('title') };
}

export default function Page() {
  return (
    <Screen permission="live.manage">
      <LiveSessionsPage />
    </Screen>
  );
}
