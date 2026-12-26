'use client';

import { HStack, IconButton, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { MinusIcon, PlusIcon } from '../shop/Icons';

/** − 2 + : the buyer's quantity (1 to `max`, the API's limit per item). */
export function QuantityStepper({
  value,
  onChange,
  max = 20,
  disabled = false,
  label,
}: {
  value: number;
  onChange: (next: number) => void;
  max?: number;
  disabled?: boolean;
  /** What is being counted, for screen readers. */
  label: string;
}) {
  const t = useTranslations('shop.cart');
  return (
    <HStack
      gap="0"
      borderWidth="1px"
      borderColor="border.emphasized"
      rounded="full"
      h={{ base: '12' }}
      role="group"
      aria-label={label}
    >
      <IconButton
        variant="ghost"
        rounded="full"
        size="sm"
        aria-label={t('less')}
        disabled={disabled || value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <MinusIcon />
      </IconButton>
      <Text minW="7" textAlign="center" fontWeight="semibold" aria-live="polite">
        {value}
      </Text>
      <IconButton
        variant="ghost"
        rounded="full"
        size="sm"
        aria-label={t('more')}
        disabled={disabled || value >= max}
        onClick={() => onChange(value + 1)}
      >
        <PlusIcon />
      </IconButton>
    </HStack>
  );
}
