import { Button, HStack } from '@chakra-ui/react';

/** A row of pill buttons that picks one filter value (the chosen one is pressed and dark). */
export function PillFilter<V extends string>({
  label,
  value,
  onChange,
  options,
  wrap = false,
}: {
  label: string;
  value: V;
  onChange: (value: V) => void;
  options: readonly { value: V; label: string }[];
  /** Many choices: wrap onto more lines instead of scrolling sideways. */
  wrap?: boolean;
}) {
  return (
    <HStack
      role="group"
      aria-label={label}
      gap="1"
      p="1"
      bg="bg"
      rounded={wrap ? '3xl' : 'full'}
      flexWrap={wrap ? 'wrap' : 'nowrap'}
      borderWidth="1px"
      borderColor="border.muted"
      shadow="xs"
      w="fit-content"
      maxW="full"
      overflowX={wrap ? 'visible' : 'auto'}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Button
            key={o.value || 'all'}
            size="sm"
            rounded="full"
            px="4"
            flexShrink={0}
            variant="ghost"
            color={on ? 'white' : 'fg.muted'}
            bg={on ? 'gray.900' : undefined}
            _hover={{ bg: on ? 'gray.900' : 'bg.muted' }}
            aria-pressed={on}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </Button>
        );
      })}
    </HStack>
  );
}
