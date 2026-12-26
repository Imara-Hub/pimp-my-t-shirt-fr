'use client';

import { ChakraProvider } from '@chakra-ui/react';
import { ThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';
import { ApolloWrapper } from '@/lib/apollo/client';
import { EmotionRegistry } from './EmotionRegistry';
import { system } from '@/theme/system';

/** Everything client components need: GraphQL (Apollo), the UI system (Chakra) and colour mode. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <EmotionRegistry>
      <ApolloWrapper>
        <ChakraProvider value={system}>
          <ThemeProvider attribute="class" disableTransitionOnChange>
            {children}
          </ThemeProvider>
        </ChakraProvider>
      </ApolloWrapper>
    </EmotionRegistry>
  );
}
