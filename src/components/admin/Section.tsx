import { Card, Flex, Heading, HStack } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** A titled card on a dashboard page. */
export function Section({
  id,
  title,
  actions,
  children,
}: {
  /** For links to this card (it then stops clear of the sticky top bar). */
  id?: string;
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card.Root
      as="section"
      id={id}
      scrollMarginTop="24"
      variant="outline"
      rounded="2xl"
      borderColor="border.muted"
      shadow="xs"
    >
      <Card.Header>
        <Flex gap="3" align="center" wrap="wrap">
          <Heading as="h2" fontSize="lg" fontWeight="bold">
            {title}
          </Heading>
          {actions ? (
            <HStack ms="auto" gap="2" wrap="wrap">
              {actions}
            </HStack>
          ) : null}
        </Flex>
      </Card.Header>
      <Card.Body>{children}</Card.Body>
    </Card.Root>
  );
}
