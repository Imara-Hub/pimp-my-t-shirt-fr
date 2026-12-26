'use client';

import { Field, Text } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** A value shown where a form field would be, because it is changed elsewhere (e.g. in the POS). */
export function LockedValue({
  label,
  hint,
  children,
}: {
  label: ReactNode;
  hint: ReactNode;
  children: ReactNode;
}) {
  return (
    <Field.Root readOnly>
      <Field.Label>{label}</Field.Label>
      <Text
        w="full"
        px="3"
        py="2"
        minH="10"
        rounded="l2"
        bg="bg.muted"
        borderWidth="1px"
        borderColor="border.muted"
        fontSize="sm"
      >
        {children}
      </Text>
      <Field.HelperText>{hint}</Field.HelperText>
    </Field.Root>
  );
}
