import { Box } from '@chakra-ui/react';

/** A round sample of a colour code from the API (`#1a1a1a`). */
export function ColourSwatch({ hex, size = '4' }: { hex: string; size?: string }) {
  return (
    <Box
      boxSize={size}
      rounded="full"
      borderWidth="1px"
      flexShrink={0}
      style={{ background: hex }}
    />
  );
}
