import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests against a throwaway backend (`yarn e2e:server` in the backend folder: a fresh
 * in-memory database, no owner yet) and this app's dev server on its own port and build folder.
 * Nothing here touches real data.
 */
const API_PORT = 4100;
const WEB_PORT = 3100;
export const E2E = {
  webOrigin: `http://localhost:${WEB_PORT}`,
  apiUrl: `http://localhost:${API_PORT}/graphql`,
  adminPath: '/e2e-staff',
  /** Test-only; the same default as the backend's e2e:server. */
  setupToken: 'e2e-only-setup-token-not-a-real-secret-0000',
};
const backendDir = resolve(process.env.BACKEND_DIR ?? '../pimp-my-t-shirt-be');

export default defineConfig({
  testDir: 'e2e',
  // One backend for the whole run, and the tests build on each other (sign-up first): in order.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: E2E.webOrigin, trace: 'retain-on-failure', locale: 'sw-TZ' },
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
      command: `yarn dev -p ${WEB_PORT}`,
      url: E2E.webOrigin,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        NEXT_DIST_DIR: '.next-e2e',
        NEXT_PUBLIC_GRAPHQL_URL: E2E.apiUrl,
        ADMIN_PATH: E2E.adminPath,
      },
    },
  ],
});
