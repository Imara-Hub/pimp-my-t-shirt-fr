import type { Page } from '@playwright/test';
import { E2E } from '../playwright.config';

/** Test-only accounts in the throwaway e2e database. */
export const OWNER = {
  name: 'E2E Owner',
  email: 'owner@e2e.local',
  password: 'E2e-Owner-Pass-1',
};

export const admin = (path = '') => `/admin${path}`;

/** A GraphQL call from the test runner itself (not the browser): no cookie, so no CSRF check. */
export async function api<T>(
  query: string,
  variables: Record<string, unknown> = {},
  token?: string,
): Promise<T> {
  const res = await fetch(E2E.apiUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).join('; '));
  return body.data!;
}

/** Signs the e2e owner up through the API if no owner exists yet (when a spec runs alone). */
export async function ensureOwner(): Promise<void> {
  const { ownerSignUpOpen } = await api<{ ownerSignUpOpen: boolean }>('{ ownerSignUpOpen }');
  if (!ownerSignUpOpen) return;
  await api('mutation ($input: SignUpOwnerInput!) { signUpOwner(input: $input) { accessToken } }', {
    input: {
      name: OWNER.name,
      email: OWNER.email,
      password: OWNER.password,
      setupToken: E2E.setupToken,
    },
  });
}

/** A tiny real PNG (the API checks the file's real type). */
export const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

export async function ownerToken(): Promise<string> {
  const data = await api<{ login: { accessToken: string } }>(
    'mutation ($input: LoginInput!) { login(input: $input) { accessToken } }',
    { input: { email: OWNER.email, password: OWNER.password } },
  );
  return data.login.accessToken;
}

/** The owner creates a staff member; returns the temporary password. */
export async function createStaff(email: string, name: string, role: string): Promise<string> {
  const data = await api<{ createStaff: { temporaryPassword: string } }>(
    'mutation ($input: CreateStaffInput!) { createStaff(input: $input) { temporaryPassword } }',
    { input: { email, name, role } },
    await ownerToken(),
  );
  return data.createStaff.temporaryPassword;
}

/**
 * A staff member ready to log in with `password` (created by the owner, temporary password already
 * replaced through the API). Safe to call again: an existing account is only logged in.
 */
export async function readyStaff(email: string, name: string, role: string, password: string) {
  try {
    await api('mutation ($input: LoginInput!) { login(input: $input) { accessToken } }', {
      input: { email, password },
    });
    return;
  } catch {
    // Not there yet: create it below.
  }
  const temporary = await createStaff(email, name, role);
  const { login } = await api<{ login: { accessToken: string } }>(
    'mutation ($input: LoginInput!) { login(input: $input) { accessToken } }',
    { input: { email, password: temporary } },
  );
  await api(
    'mutation ($input: ChangePasswordInput!) { changePassword(input: $input) { accessToken } }',
    { input: { currentPassword: temporary, newPassword: password } },
    login.accessToken,
  );
}

/** A form field by its label (the hidden `*` of required fields ignored). */
export function field(page: Pick<Page, 'getByLabel'>, label: string) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return page.getByLabel(new RegExp(`^${escaped}\\s*\\*?$`));
}

/** Fills in and sends the login form, without waiting for the answer. */
export async function submitLogin(page: Page, email: string, password: string): Promise<void> {
  await page.goto(admin('/login'));
  await field(page, 'Barua pepe').fill(email);
  await field(page, 'Nenosiri').fill(password);
  await page.getByRole('button', { name: 'Ingia' }).click();
}

/**
 * Logs in and waits until the login page is left (the dashboard, or the new-password page).
 * Opening another page before that would cancel the login.
 */
export async function logIn(page: Page, email: string, password: string): Promise<void> {
  await submitLogin(page, email, password);
  await page.waitForURL((url) => !url.pathname.endsWith('/login'));
}

/** The dashboard home's greeting (by time of day, first name only). */
export const greeting = (name: string, language: 'sw' | 'en' = 'sw') =>
  language === 'sw'
    ? new RegExp(`^Habari za (asubuhi|mchana|jioni), ${name.split(' ')[0]}$`)
    : new RegExp(`^Good (morning|afternoon|evening), ${name.split(' ')[0]}$`);

/** Logout lives in the account menu at the top right. */
export async function logOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Akaunti yako' }).click();
  await page.getByRole('menuitem', { name: 'Toka' }).click();
}
