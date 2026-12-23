import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Pimp My T-shirt',
  description: 'Fulana za kawaida na za kuchapishwa (DTF) Tanzania',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // Swahili is the default language. next-themes changes the class on <html> before React
    // hydrates, hence suppressHydrationWarning.
    <html lang="sw" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
