import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CataloguePage } from '@/features/shop/CataloguePage';
import { shopMetadata } from '@/features/shop/metadata';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('shop');
  return shopMetadata({
    locale,
    path: '/products',
    title: t('catalogue.title'),
    description: t('meta.description'),
  });
}

export default async function ProductsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  return <CataloguePage locale={locale} searchParams={await searchParams} />;
}
