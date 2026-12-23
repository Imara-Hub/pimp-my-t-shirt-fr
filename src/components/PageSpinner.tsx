'use client';

import { Center, Spinner } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';

export function PageSpinner() {
  const t = useTranslations('common');
  return (
    <Center minH="60vh" role="status" aria-live="polite">
      <Spinner size="lg" color="brand.solid" aria-label={t('loading')} />
    </Center>
  );
}
