import { Box } from '@chakra-ui/react';

const LOOK = {
  new: { bg: 'accent.solid', color: 'accent.contrast' },
  sale: { bg: 'sale', color: 'white' },
  out: { bg: 'gray.900', color: 'white' },
} as const;

/** A small pill over a product: new, on sale or sold out. */
export function ShopTag({ children, tone }: { children: string; tone: keyof typeof LOOK }) {
  return (
    <Box
      as="span"
      px="2.5"
      py="1"
      rounded="full"
      fontSize="2xs"
      fontWeight="bold"
      letterSpacing="0.08em"
      textTransform="uppercase"
      lineHeight="1"
      {...LOOK[tone]}
    >
      {children}
    </Box>
  );
}
