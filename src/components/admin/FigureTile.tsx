import { Box, HStack, Stack, Text } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** One headline figure on a dashboard page (the value is formatted by the caller). */
export function FigureTile({
  label,
  value,
  help,
  icon,
  tone = 'plain',
}: {
  label: string;
  value: ReactNode;
  help?: ReactNode;
  icon?: ReactNode;
  tone?: 'plain' | 'accent' | 'warn';
}) {
  const accent = tone === 'accent';
  const warn = tone === 'warn';
  return (
    <Stack
      gap="2"
      p="4"
      rounded="2xl"
      borderWidth="1px"
      borderColor={accent ? 'transparent' : warn ? 'orange.muted' : 'border.muted'}
      bg={accent ? '#ffc53d' : warn ? 'orange.subtle' : 'bg'}
      color={accent ? 'gray.900' : warn ? 'orange.fg' : undefined}
      shadow="xs"
    >
      <HStack justify="space-between" gap="2" align="start">
        <Text
          fontSize="sm"
          fontWeight="medium"
          color={accent ? 'gray.800' : warn ? 'orange.fg' : 'fg.muted'}
        >
          {label}
        </Text>
        {icon ? (
          <Box
            display="grid"
            placeItems="center"
            boxSize="8"
            flexShrink={0}
            rounded="full"
            bg={accent ? 'blackAlpha.100' : 'bg.muted'}
            aria-hidden="true"
          >
            {icon}
          </Box>
        ) : null}
      </HStack>
      <Text
        fontSize={{ base: 'lg', md: 'xl' }}
        fontWeight="black"
        letterSpacing="-0.02em"
        lineHeight="1.15"
      >
        {value}
      </Text>
      {help ? (
        <Text fontSize="xs" color={accent ? 'gray.800' : 'fg.muted'}>
          {help}
        </Text>
      ) : null}
    </Stack>
  );
}
