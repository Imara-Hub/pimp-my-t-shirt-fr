import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CataloguePage } from '@/features/shop/CataloguePage';
import { shopMetadata } from '@/features/shop/metadata';
import { getShopLayout } from '@/features/shop/server';
import { pickText } from '@/lib/pick-text';

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function categoryOf(slug: string) {
  const { categories } = await getShopLayout();
  return categories.find((c) => c.slug === slug) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const category = await categoryOf(slug);
  if (!category) return {};
  return shopMetadata({
    locale,
    path: `/c/${category.slug}`,
    title: pickText(category.name, locale),
    description: pickText(category.description, locale) || null,
    image: category.imageUrl ? { url: category.imageUrl, width: 1200, height: 800 } : null,
  });
}

/** One category's products (only active categories exist on the storefront). */
export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const category = await categoryOf(slug);
  if (!category) notFound();
  return <CataloguePage locale={locale} searchParams={await searchParams} category={category} />;
}
