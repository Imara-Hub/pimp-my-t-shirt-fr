import type { NextConfig } from 'next';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import createNextIntlPlugin from 'next-intl/plugin';
import { checkEnv } from './src/lib/env-check';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The browser tests use their own build folder, so they can run next to `yarn dev`.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  poweredByHeader: false,
  // The dashboard access link carries its key in the address: never print it in the server log.
  logging: { incomingRequests: { ignore: [/[?&]key=/] } },
};

const withNextIntl = createNextIntlPlugin();

// Fails `next dev`, `next build` and `next start` early with a clear message on bad settings.
export default function config(phase: string): NextConfig {
  checkEnv(process.env, { building: phase === PHASE_PRODUCTION_BUILD });
  return withNextIntl(nextConfig);
}
