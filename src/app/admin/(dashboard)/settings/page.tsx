import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { SettingsPage } from '@/features/admin-settings/SettingsPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('settings'))('title') };
}

export default function Page() {
  return (
    <Screen permission="settings.manage">
      <SettingsPage />
    </Screen>
  );
}
