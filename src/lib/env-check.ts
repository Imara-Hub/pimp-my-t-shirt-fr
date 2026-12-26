import { z } from 'zod';

/**
 * The dashboard access key, in the link `/admin?key=<key>`: 32 to 128 letters, digits, `-` or
 * `_` (safe in a link without encoding), e.g. `openssl rand -base64 48 | tr '+/' '-_' | tr -d =`.
 */
const zAdminAccessKey = z
  .string()
  .regex(/^[A-Za-z0-9_-]{32,128}$/, 'must be 32-128 of A-Z, a-z, 0-9, "-" or "_"');

const zEnv = z.object({
  NEXT_PUBLIC_GRAPHQL_URL: z.url({ protocol: /^https?$/ }).optional(),
  SITE_URL: z.url({ protocol: /^https?$/ }).optional(),
  ADMIN_ACCESS_KEY: zAdminAccessKey,
});

/**
 * Throws with every problem listed. Used by next.config.ts. `ADMIN_ACCESS_KEY` is read only while
 * the app runs (src/proxy.ts), so a build (Docker, CI) does not need it.
 */
export function checkEnv(
  env: Record<string, string | undefined>,
  { building = false }: { building?: boolean } = {},
): void {
  const parsed = (building ? zEnv.partial({ ADMIN_ACCESS_KEY: true }) : zEnv).safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment (see .env.example):\n${problems.join('\n')}`);
  }
}
