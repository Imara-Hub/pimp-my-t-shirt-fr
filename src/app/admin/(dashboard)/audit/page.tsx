import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { AuditPage } from '@/features/admin-audit/AuditPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('audit'))('title') };
}

export default function Page() {
  return (
    <Screen permission="audit.view">
      <AuditPage />
    </Screen>
  );
}
