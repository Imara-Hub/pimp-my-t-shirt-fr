import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { NewLiveSessionPage } from '@/features/admin-live/NewLiveSessionPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('live'))('add') };
}

export default function Page() {
  return (
    <Screen permission="live.manage">
      <NewLiveSessionPage />
    </Screen>
  );
}
