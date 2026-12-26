/**
 * The shop's public address (server only), for links in search results, share previews and the
 * sitemap. Checked by next.config.ts (env-check.ts).
 */
export const SITE_URL = (process.env.SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
