import { Box } from '@chakra-ui/react';

/** A small pulsing dot for a session that is live now (still under reduced motion). */
export function LiveDot() {
  return (
    <Box
      as="span"
      display="inline-block"
      boxSize="2"
      rounded="full"
      bg="currentColor"
      me="1"
      aria-hidden="true"
      animation="pulse 1.4s ease-in-out infinite"
      css={{ '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}
    />
  );
}
