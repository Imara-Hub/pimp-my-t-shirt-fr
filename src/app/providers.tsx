'use client';

import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { ThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';
import { ApolloWrapper } from '@/lib/apollo/client';

/** Everything client components need: GraphQL (Apollo), the UI system (Chakra) and colour mode. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ApolloWrapper>
      <ChakraProvider value={defaultSystem}>
        <ThemeProvider attribute="class" disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </ChakraProvider>
    </ApolloWrapper>
  );
}
