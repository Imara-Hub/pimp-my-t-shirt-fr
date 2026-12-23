import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { CustomerList } from '@/features/admin-customers/CustomerList';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('customers'))('title') };
}

export default function Page() {
  return (
    <Screen permission="customers.view">
      <CustomerList />
    </Screen>
  );
}
