import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { TrackView } from '@/features/checkout/TrackView';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('shop.track');
  return { title: t('title'), robots: { index: false } };
}

export default function TrackPage() {
  return <TrackView />;
}
