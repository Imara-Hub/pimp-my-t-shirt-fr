import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CheckoutView } from '@/features/checkout/CheckoutView';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.checkout');
  return { title: t('title'), robots: { index: false } };
}

export default function CheckoutPage() {
  return <CheckoutView />;
}
