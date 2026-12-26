import { Box, Heading, HStack, Link, Stack, Text } from '@chakra-ui/react';
import NextLink from 'next/link';
import type { ReactNode } from 'react';
import { ArrowIcon } from './ArrowIcon';
import styles from './tiles.module.css';

/**
 * A home section's title (with an optional small line above and a sentence under it) and an
 * optional "view all" pill button on the right.
 */
export function SectionHeading({
  children,
  eyebrow,
  intro,
  href,
  linkLabel,
}: {
  children: ReactNode;
  eyebrow?: string;
  intro?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <HStack justify="space-between" align="end" mb={{ base: '5', md: '7' }} gap="4">
      <Stack gap="1.5" minW="0">
        {eyebrow ? (
          <HStack gap="2" fontSize="xs" fontWeight="bold" letterSpacing="0.18em" color="fg.muted">
            <Box h="2px" w="6" bg="accent.solid" rounded="full" />
            <Text textTransform="uppercase">{eyebrow}</Text>
          </HStack>
        ) : null}
        <Heading
          as="h2"
          fontSize={{ base: '2xl', md: '3xl' }}
          fontWeight="black"
          letterSpacing="-0.02em"
          lineHeight="1.1"
        >
          {children}
        </Heading>
        {intro ? (
          <Text color="fg.muted" fontSize={{ base: 'sm', md: 'md' }}>
            {intro}
          </Text>
        ) : null}
      </Stack>
      {href && linkLabel ? (
        <Link
          asChild
          className={styles.more}
          flexShrink={0}
          display="inline-flex"
          alignItems="center"
          gap="2"
          h={{ base: '9', md: '10' }}
          px={{ base: '3.5', md: '5' }}
          rounded="full"
          borderWidth="1px"
          borderColor="border.emphasized"
          fontSize="sm"
          fontWeight="semibold"
          whiteSpace="nowrap"
          transition="background-color 0.2s, color 0.2s, border-color 0.2s"
          _hover={{
            bg: 'brand.solid',
            color: 'brand.contrast',
            borderColor: 'brand.solid',
            textDecoration: 'none',
          }}
          focusVisibleRing="outside"
        >
          <NextLink href={href}>
            {linkLabel}
            <ArrowIcon size={15} />
          </NextLink>
        </Link>
      ) : null}
    </HStack>
  );
}
