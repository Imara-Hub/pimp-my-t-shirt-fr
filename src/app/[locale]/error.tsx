'use client';

import { Button, Container, Heading, Stack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';

/** The shop API could not be reached (or answered with an error): say so and offer to try again. */
export default function ShopError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('shop.page');
  return (
    <Container maxW="xl" py={{ base: '16', md: '24' }} textAlign="center">
      <Stack gap="4" align="center" role="alert">
        <Heading as="h1" fontSize="2xl">
          {t('errorTitle')}
        </Heading>
        <Text color="fg.muted">{t('errorText')}</Text>
        <Button rounded="full" onClick={reset}>
          {t('retry')}
        </Button>
      </Stack>
    </Container>
  );
}
