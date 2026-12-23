'use client';

import { Box, Card, Center, Flex, Heading, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LocaleSwitch } from '@/components/LocaleSwitch';

/** The frame of the login, sign-up and password pages. */
export function AuthCard({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  const t = useTranslations('common');
  return (
    <Center minH="100vh" bg="bg.muted" px="4" py="10">
      <Box w="full" maxW="md">
        <Flex justify="space-between" align="center" mb="4">
          <Text fontWeight="bold" color="brand.fg">
            {t('appName')}
          </Text>
          <LocaleSwitch />
        </Flex>
        <Card.Root>
          <Card.Header>
            <Heading as="h1" size="lg">
              {title}
            </Heading>
            {intro ? <Text color="fg.muted">{intro}</Text> : null}
          </Card.Header>
          <Card.Body>{children}</Card.Body>
        </Card.Root>
      </Box>
    </Center>
  );
}
