'use client';

import { Flex, Heading, HStack, Link, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import type { ReactNode } from 'react';

/** A dashboard page title, with an optional back link, intro and actions on the right. */
export function PageHeader({
  title,
  intro,
  back,
  actions,
  badge,
}: {
  title: ReactNode;
  intro?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <Stack gap="2" mb="6">
      {back ? (
        <Link
          asChild
          fontSize="sm"
          fontWeight="medium"
          color="fg.muted"
          alignSelf="start"
          _hover={{ color: 'fg', textDecoration: 'none' }}
        >
          <NextLink href={back.href}>← {back.label}</NextLink>
        </Link>
      ) : null}
      <Flex gap="4" align="center" wrap="wrap">
        <HStack gap="3" wrap="wrap">
          <Heading
            as="h1"
            fontSize={{ base: '2xl', md: '3xl' }}
            fontWeight="black"
            letterSpacing="-0.02em"
          >
            {title}
          </Heading>
          {badge}
        </HStack>
        {actions ? (
          <HStack ms="auto" gap="2" wrap="wrap">
            {actions}
          </HStack>
        ) : null}
      </Flex>
      {intro ? <Text color="fg.muted">{intro}</Text> : null}
    </Stack>
  );
}
