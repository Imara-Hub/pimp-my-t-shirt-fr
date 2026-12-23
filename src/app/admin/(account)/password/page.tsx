import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ChangePasswordForm } from '@/features/admin-auth/ChangePasswordForm';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('auth'))('password.title') };
}

export default function PasswordPage() {
  return <ChangePasswordForm />;
}
