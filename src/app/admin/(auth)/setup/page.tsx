import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { OwnerSignUpForm } from '@/features/admin-auth/OwnerSignUpForm';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('setup.title') };
}

export default function SetupPage() {
  return <OwnerSignUpForm />;
}
