'use client';

import { useApolloClient } from '@apollo/client/react';
import { Box, Button, Container, Field, Heading, Input, Stack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { TrackOrderDocument } from '@/graphql/generated/graphql';
import { useErrorText } from '@/lib/use-error-text';
import { OrderPanel, type PublicOrder } from './OrderPanel';

/** Order tracking: the public code and the phone the order was placed with (kept in memory). */
export function TrackView() {
  const t = useTranslations('shop.track');
  const client = useApolloClient();
  const errorText = useErrorText();
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<{ order: PublicOrder; phone: string } | null>(null);

  if (found) {
    return (
      <Container maxW="4xl" px={{ base: '4', md: '6' }} py={{ base: '8', md: '12' }}>
        <OrderPanel initial={found.order} phone={found.phone} />
      </Container>
    );
  }

  return (
    <Container maxW="md" px={{ base: '4', md: '6' }} py={{ base: '10', md: '16' }}>
      <Stack
        as="form"
        gap="5"
        p={{ base: '6', md: '8' }}
        rounded="3xl"
        bg="bg.subtle"
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          client
            .query({
              query: TrackOrderDocument,
              variables: { publicCode: code.trim().toUpperCase(), phone: phone.trim() },
              fetchPolicy: 'no-cache',
            })
            .then(({ data }) => setFound({ order: data!.trackOrder, phone: phone.trim() }))
            .catch((err: unknown) => setError(errorText(err)))
            .finally(() => setBusy(false));
        }}
      >
        <Stack gap="1">
          <Heading as="h1" fontSize="2xl" fontWeight="black">
            {t('title')}
          </Heading>
          <Text color="fg.muted" fontSize="sm">
            {t('intro')}
          </Text>
        </Stack>
        <Field.Root required>
          <Field.Label>{t('code')}</Field.Label>
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            rounded="xl"
            h="12"
            bg="bg"
            required
          />
        </Field.Root>
        <Field.Root required>
          <Field.Label>{t('phone')}</Field.Label>
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0712 345 678"
            rounded="xl"
            h="12"
            bg="bg"
            required
          />
        </Field.Root>
        {error ? (
          <Box role="alert" fontSize="sm" color="fg.error">
            {error}
          </Box>
        ) : null}
        <Button type="submit" rounded="full" h="12" fontWeight="bold" loading={busy}>
          {t('find')}
        </Button>
      </Stack>
    </Container>
  );
}
