import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdminHome } from '@/features/admin-shell/AdminHome';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('admin'))('title') };
}

export default function AdminHomePage() {
  return <AdminHome />;
}
