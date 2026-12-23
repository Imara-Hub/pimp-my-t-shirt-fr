import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { CustomerPage } from '@/features/admin-customers/CustomerPage';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('customers'))('customer') };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Screen permission="customers.view">
      <CustomerPage id={(await params).id} />
    </Screen>
  );
}
