import { Card, Flex, Heading, HStack } from '@chakra-ui/react';
import type { ReactNode } from 'react';

/** A titled card on a dashboard page. */
export function Section({
  title,
  actions,
  children,
}: {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card.Root as="section" variant="outline">
      <Card.Header>
        <Flex gap="3" align="center" wrap="wrap">
          <Heading as="h2" size="md">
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
