import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Screen } from '@/features/admin-shell/Screen';
import { InfoPageEditor } from '@/features/admin-content/InfoPageEditor';
import { pageKeyOf } from '@/features/admin-content/info-pages';

type Params = Promise<{ key: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const key = pageKeyOf((await params).key);
  const t = await getTranslations('content.pages.key');
  return { title: key ? t(key) : undefined };
}

export default async function Page({ params }: { params: Params }) {
  const key = pageKeyOf((await params).key);
  if (!key) notFound();
  return (
    <Screen permission="content.manage">
      <InfoPageEditor pageKey={key} />
    </Screen>
  );
}
