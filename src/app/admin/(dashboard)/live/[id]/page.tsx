import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { LiveSessionPage } from '@/features/admin-live/LiveSessionPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('live'))('session') };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Screen permission="live.manage">
      <LiveSessionPage id={(await params).id} />
    </Screen>
  );
}
