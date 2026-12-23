import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { OutboxPage } from '@/features/admin-notifications/OutboxPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('outbox'))('title') };
}

export default function Page() {
  return (
    <Screen permission="notifications.view">
      <OutboxPage />
    </Screen>
  );
}
