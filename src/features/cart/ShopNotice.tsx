import { Box, Heading, type BoxProps, type HeadingProps } from '@chakra-ui/react';

/** A refusal or failure the buyer must read (cart, checkout, order): announced at once. */
export function ErrorBox(props: BoxProps) {
  return (
    <Box role="alert" p="4" rounded="xl" bg="red.50" color="red.700" fontSize="sm" {...props} />
  );
}

/** The big title of the cart and checkout pages. */
export function ShopPageTitle(props: HeadingProps) {
  return (
    <Heading
      as="h1"
      fontSize={{ base: '3xl', md: '4xl' }}
      fontWeight="black"
      letterSpacing="-0.03em"
      {...props}
    />
  );
}
