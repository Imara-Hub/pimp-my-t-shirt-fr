import { createHmac } from 'node:crypto';
import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests against a throwaway backend (`yarn e2e:server` in the backend folder: a fresh
 * in-memory database, no owner yet) and a production build of this app on its own port and build
 * folder. A build, not `next dev`: the dev server rewrites its files while pages compile, and on
 * Windows those rewrites fail at random (EPERM), which made pages answer 500 mid-test.
 * Nothing here touches real data.
 */
const API_PORT = 4100;
const WEB_PORT = 3100;
export const E2E = {
  webOrigin: `http://localhost:${WEB_PORT}`,
  apiUrl: `http://localhost:${API_PORT}/graphql`,
  /** Test-only dashboard access key (the link `/admin?key=…`). */
  adminAccessKey: 'e2e-only-admin-access-key-not-a-real-secret-0000',
  /** Test-only; the same default as the backend's e2e:server. */
  setupToken: 'e2e-only-setup-token-not-a-real-secret-0000',
};
/**
 * Every test starts with the cookie the access link gives (src/lib/admin-path.ts makes the same
 * HMAC), so tests open dashboard pages directly; admin-auth.spec.ts checks the link itself.
 */
const unlocked = {
  cookies: [
    {
      name: 'pmt_admin_access',
      value: createHmac('sha256', E2E.adminAccessKey)
        .update('pmt-admin-access-v1')
        .digest('base64url'),
      domain: 'localhost',
      path: '/admin',
      expires: -1,
      httpOnly: true,
      secure: false,
      sameSite: 'Lax' as const,
    },
  ],
  origins: [],
};
const backendDir = resolve(process.env.BACKEND_DIR ?? '../pimp-my-t-shirt-be');

export default defineConfig({
  testDir: 'e2e',
  // One backend for the whole run, and the tests build on each other (sign-up first): in order.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: E2E.webOrigin,
    trace: 'retain-on-failure',
    locale: 'sw-TZ',
    storageState: unlocked,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'yarn e2e:server',
      cwd: backendDir,
      url: `http://localhost:${API_PORT}/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        E2E_API_PORT: String(API_PORT),
        E2E_WEB_ORIGIN: E2E.webOrigin,
        E2E_SETUP_TOKEN: E2E.setupToken,
      },
    },
    {
      // NEXT_PUBLIC_GRAPHQL_URL is built into the pages, so the build is made for this run.
      command: `node scripts/clean-e2e.mjs && yarn build && yarn start -p ${WEB_PORT}`,
      url: E2E.webOrigin,
      reuseExistingServer: false,
      timeout: 400_000,
      env: {
        NEXT_DIST_DIR: '.next-e2e',
        NEXT_PUBLIC_GRAPHQL_URL: E2E.apiUrl,
        ADMIN_ACCESS_KEY: E2E.adminAccessKey,
      },
    },
  ],
});
