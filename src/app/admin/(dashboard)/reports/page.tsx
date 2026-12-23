import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { ReportsPage } from '@/features/admin-reports/ReportsPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('reports'))('title') };
}

export default function Page() {
  return (
    <Screen permission="reports.view">
      <ReportsPage />
    </Screen>
  );
}
