import { z } from 'zod';

/**
 * The secret dashboard path: `/` and then 8 to 64 lower-case letters, digits or dashes. Never
 * `/admin` (the real route folder, which answers 404 when opened directly).
 */
export const zAdminPath = z
  .string()
  .regex(/^\/[a-z0-9-]{8,64}$/, 'must be "/" followed by 8-64 of a-z, 0-9 or "-"')
  .refine((p) => !p.startsWith('/admin'), 'must not start with /admin')
  .refine(
    (p) => !['/sw', '/en'].some((l) => p === l || p.startsWith(`${l}-`)),
    'clashes with a language path',
  );

const zEnv = z.object({
  NEXT_PUBLIC_GRAPHQL_URL: z.url({ protocol: /^https?$/ }).optional(),
  ADMIN_PATH: zAdminPath,
});

/**
 * Throws with every problem listed. Used by next.config.ts. `ADMIN_PATH` is read only while the app
 * runs (src/proxy.ts), so a build (Docker, CI) does not need it.
 */
export function checkEnv(
  env: Record<string, string | undefined>,
  { building = false }: { building?: boolean } = {},
): void {
  const parsed = (building ? zEnv.partial({ ADMIN_PATH: true }) : zEnv).safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment (see .env.example):\n${problems.join('\n')}`);
  }
}
