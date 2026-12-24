import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { CustomOrdersPage } from '@/features/admin-custom/CustomOrdersPage';
import { CUSTOM_STATUSES } from '@/features/admin-custom/custom-rules';
import { allowedParam, type SearchParams } from '@/lib/search-param';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('custom'))('title') };
}

/** `?status=SUBMITTED` opens the list with that filter (links from the dashboard home). */
export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const status = await allowedParam(searchParams, 'status', CUSTOM_STATUSES);
  return (
    <Screen permission="customOrders.view">
      <CustomOrdersPage initialStatus={status} />
    </Screen>
  );
}
