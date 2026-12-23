'use client';

import { Alert, Button, Center, Spinner } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useErrorText } from '@/lib/use-error-text';

/** While a screen's data is loading, or why it could not load (with a retry). */
export function QueryState({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const t = useTranslations('ui');
  const errorText = useErrorText();
  if (!error) {
    return (
      <Center py="12">
        <Spinner size="lg" color="brand.solid" aria-label={t('loading')} />
      </Center>
    );
  }
  return (
    <Alert.Root status="error" role="alert">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{errorText(error)}</Alert.Title>
      </Alert.Content>
      {onRetry ? (
        <Button size="sm" variant="outline" onClick={onRetry}>
          {t('retry')}
        </Button>
      ) : null}
    </Alert.Root>
  );
}
