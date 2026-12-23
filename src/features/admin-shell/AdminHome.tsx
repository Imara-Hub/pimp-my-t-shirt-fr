'use client';

import { Heading, Stack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useSession } from '@/features/admin-auth/SessionProvider';

export function AdminHome() {
  const state = useSession();
  const t = useTranslations('admin');
  if (state.status !== 'signedIn') return null;
  return (
    <Stack gap="2">
      <Heading as="h1" size="xl">
        {t('home.welcome', { name: state.staff.name })}
      </Heading>
      <Text color="fg.muted">{t('home.intro', { role: t(`roles.${state.staff.role}`) })}</Text>
    </Stack>
  );
}
