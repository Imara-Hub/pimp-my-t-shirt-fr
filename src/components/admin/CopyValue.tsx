'use client';

import { Button, Clipboard, HStack } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** A value shown next to a "copy" button that says when it has copied. */
export function CopyValue({
  value,
  copyLabel,
  copiedLabel,
  children,
  onDark = false,
}: {
  value: string;
  copyLabel: string;
  copiedLabel: string;
  /** On a dark card: the button is the brand yellow. */
  onDark?: boolean;
  /** How the value is shown (a code block, a read-only input). */
  children: ReactNode;
}) {
  return (
    <Clipboard.Root value={value}>
      <HStack gap="2" maxW="xl">
        {children}
        <Clipboard.Trigger asChild>
          <Button
            size="sm"
            variant={onDark ? 'solid' : 'outline'}
            rounded={onDark ? 'full' : undefined}
            bg={onDark ? '#ffc53d' : undefined}
            color={onDark ? 'gray.900' : undefined}
            _hover={onDark ? { bg: '#f5b71f' } : undefined}
            flexShrink={0}
          >
            <Clipboard.Indicator copied={copiedLabel}>{copyLabel}</Clipboard.Indicator>
          </Button>
        </Clipboard.Trigger>
      </HStack>
    </Clipboard.Root>
  );
}
