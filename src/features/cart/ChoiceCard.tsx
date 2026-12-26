import { Box, HStack } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** A radio choice drawn as a card (delivery, payment). The native radio keeps keyboard use. */
export function ChoiceCard({
  name,
  value,
  checked,
  disabled = false,
  onChange,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <Box
      as="label"
      display="block"
      position="relative"
      cursor={disabled ? 'not-allowed' : 'pointer'}
      opacity={disabled ? 0.55 : 1}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="peer"
        style={{ position: 'absolute', opacity: 0, inset: 0, cursor: 'inherit' }}
      />
      <HStack
        gap="3"
        align="start"
        p="4"
        rounded="2xl"
        borderWidth="1.5px"
        borderColor={checked ? 'brand.solid' : 'border'}
        bg={checked ? 'bg.subtle' : 'bg'}
        transition="border-color 0.15s, background-color 0.15s"
        _hover={disabled ? undefined : { borderColor: 'fg' }}
        _peerFocusVisible={{
          outline: '2px solid',
          outlineColor: 'colorPalette.focusRing',
          outlineOffset: '2px',
        }}
      >
        <Box
          mt="0.5"
          boxSize="4.5"
          flexShrink={0}
          rounded="full"
          borderWidth={checked ? '5px' : '1.5px'}
          borderColor={checked ? 'brand.solid' : 'border.emphasized'}
          bg="bg"
        />
        <Box flex="1" minW="0">
          {children}
        </Box>
      </HStack>
    </Box>
  );
}
