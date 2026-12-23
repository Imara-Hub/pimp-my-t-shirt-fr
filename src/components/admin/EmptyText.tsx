import { Text } from '@chakra-ui/react';

export function EmptyText({ children }: { children: string }) {
  return (
    <Text color="fg.muted" py="6" textAlign="center">
      {children}
    </Text>
  );
}
