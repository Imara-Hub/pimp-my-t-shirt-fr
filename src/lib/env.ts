/**
 * Public settings (sent to the browser, so never a secret). Next.js inlines NEXT_PUBLIC_* values at
 * build time, so each one must be read by its full name. Checked by next.config.ts (env-check.ts).
 */
export const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL ?? 'http://localhost:4000/graphql';
