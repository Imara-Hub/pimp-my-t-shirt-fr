import { Container, Heading, Text } from '@chakra-ui/react';

export default function HomePage() {
  return (
    <Container maxW="4xl" py="16">
      <Heading size="2xl">Pimp My T-shirt</Heading>
      <Text mt="4" color="fg.muted">
        Duka linakuja hivi karibuni.
      </Text>
    </Container>
  );
}
