'use client';

import { Button, Clipboard, HStack } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** A value shown next to a "copy" button that says when it has copied. */
export function CopyValue({
  value,
  copyLabel,
  copiedLabel,
  children,
}: {
  value: string;
  copyLabel: string;
  copiedLabel: string;
  /** How the value is shown (a code block, a read-only input). */
  children: ReactNode;
}) {
  return (
    <Clipboard.Root value={value}>
      <HStack gap="2" maxW="xl">
        {children}
        <Clipboard.Trigger asChild>
          <Button size="sm" variant="outline" flexShrink={0}>
            <Clipboard.Indicator copied={copiedLabel}>{copyLabel}</Clipboard.Indicator>
          </Button>
        </Clipboard.Trigger>
      </HStack>
    </Clipboard.Root>
  );
}
