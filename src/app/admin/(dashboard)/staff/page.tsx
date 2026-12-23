import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { StaffPage } from '@/features/admin-staff/StaffPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('staff'))('title') };
}

export default function Page() {
  return (
    <Screen permission="staff.manage">
      <StaffPage />
    </Screen>
  );
}
