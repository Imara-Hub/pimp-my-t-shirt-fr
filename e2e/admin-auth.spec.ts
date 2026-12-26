import { expect, test } from '@playwright/test';
import { E2E } from '../playwright.config';
import { admin, createStaff, field, logIn, OWNER, submitLogin, greeting, logOut } from './helpers';

// The tests build on each other (one throwaway backend, sign-up first): run in order.
test.describe.configure({ mode: 'serial' });

test.describe('a browser that never opened the access link', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('sees 404 at /admin, also with a wrong key', async ({ page }) => {
    expect((await page.goto('/admin/login'))?.status()).toBe(404);
    expect((await page.goto('/admin?key=not-the-key'))?.status()).toBe(404);
  });

  test('the access link opens the dashboard, drops the key from the address and is remembered', async ({
    page,
    context,
  }) => {
    await page.goto(`/admin/login?key=${E2E.adminAccessKey}`);
    await expect(page).toHaveURL(admin('/setup'));
    expect(page.url()).not.toContain('key=');
    const cookie = (await context.cookies()).find((c) => c.name === 'pmt_admin_access');
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.value).not.toContain(E2E.adminAccessKey);
    expect((await page.goto(admin('/login')))?.status()).toBe(200);
  });
});

test('before the owner signs up, login sends you to the one-time sign-up', async ({ page }) => {
  await page.goto(admin('/login'));
  await expect(page).toHaveURL(admin('/setup'));
  await expect(page.getByRole('heading', { name: 'Usajili wa mmiliki' })).toBeVisible();
});

test('owner sign-up: a wrong setup key is refused, the right one logs the owner in', async ({
  page,
}) => {
  await page.goto(admin('/setup'));
  await field(page, 'Jina').fill(OWNER.name);
  await field(page, 'Barua pepe').fill(OWNER.email);
  await field(page, 'Nenosiri').fill(OWNER.password);
  await field(page, 'Rudia nenosiri').fill(OWNER.password);
  const key = field(page, 'Ufunguo wa usanidi');

  await key.fill('not-the-setup-key-at-all-0000000000000');
  await page.getByRole('button', { name: 'Fungua akaunti' }).click();
  await expect(page.getByText('Ufunguo wa usanidi si sahihi.')).toBeVisible();

  await key.fill(E2E.setupToken);
  await page.getByRole('button', { name: 'Fungua akaunti' }).click();
  await expect(page).toHaveURL(admin());
  await expect(page.getByRole('heading', { name: greeting(OWNER.name) })).toBeVisible();
});

test('the sign-up is closed for good once the owner exists', async ({ page }) => {
  await page.goto(admin('/setup'));
  await expect(page.getByText('Mmiliki tayari amesajiliwa. Ingia kwa akaunti yako.')).toBeVisible();
});

test('login, a reload keeps it, logout ends it', async ({ page }) => {
  await submitLogin(page, OWNER.email, 'wrong-password-123');
  await expect(page.getByText('Barua pepe au nenosiri si sahihi.')).toBeVisible();

  await logIn(page, OWNER.email, OWNER.password);
  await expect(page.getByRole('heading', { name: greeting(OWNER.name) })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: greeting(OWNER.name) })).toBeVisible();

  await logOut(page);
  await expect(page).toHaveURL(admin('/login'));
  await expect(page.getByText('Umetoka kwenye dashibodi.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Ingia' })).toBeVisible();
  // Signed out: the dashboard sends you back to login.
  await page.goto(admin());
  await expect(page).toHaveURL(admin('/login'));
});

test('two tabs reloading at the same moment both stay logged in (refreshes never overlap)', async ({
  context,
}) => {
  const first = await context.newPage();
  await logIn(first, OWNER.email, OWNER.password);
  await expect(first.getByRole('heading', { name: greeting(OWNER.name) })).toBeVisible();
  const second = await context.newPage();
  await second.goto(admin());
  await expect(second.getByRole('heading', { name: greeting(OWNER.name) })).toBeVisible();

  await Promise.all([first.reload(), second.reload()]);
  for (const page of [first, second]) {
    await expect(page.getByRole('heading', { name: greeting(OWNER.name) })).toBeVisible();
  }
  // And a later reload still works: the login was not ended as a reused token.
  await first.reload();
  await expect(first.getByRole('heading', { name: greeting(OWNER.name) })).toBeVisible();
});

test('the language switch changes the dashboard to English and is remembered', async ({ page }) => {
  await logIn(page, OWNER.email, OWNER.password);
  await expect(page.getByRole('heading', { name: greeting(OWNER.name) })).toBeVisible();
  await page.getByRole('banner').getByRole('button', { name: 'EN' }).click();
  await expect(page.getByRole('heading', { name: greeting(OWNER.name, 'en') })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: greeting(OWNER.name, 'en') })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('a new staff member must replace the temporary password before anything else', async ({
  page,
}) => {
  const temporary = await createStaff('orders@e2e.local', 'Neema Order', 'ORDER_STAFF');
  await logIn(page, 'orders@e2e.local', temporary);
  await expect(page).toHaveURL(admin('/password'));
  await expect(
    page.getByText('Weka nenosiri jipya kabla ya kuendelea.', { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Menyu kuu' })).toHaveCount(0);

  // The dashboard is closed until the password is changed.
  await page.goto(admin());
  await expect(page).toHaveURL(admin('/password'));

  await field(page, 'Nenosiri la sasa').fill('wrong-temporary-1');
  await field(page, 'Nenosiri jipya').fill('Neema-New-Pass-1');
  await field(page, 'Rudia nenosiri jipya').fill('Neema-New-Pass-1');
  await page.getByRole('button', { name: 'Hifadhi nenosiri' }).click();
  await expect(page.getByText('Nenosiri la sasa si sahihi.')).toBeVisible();

  await field(page, 'Nenosiri la sasa').fill(temporary);
  await page.getByRole('button', { name: 'Hifadhi nenosiri' }).click();
  await expect(page).toHaveURL(admin());
  await expect(page.getByRole('heading', { name: greeting('Neema Order') })).toBeVisible();
  await expect(page.getByText('Mhudumu wa oda').first()).toBeVisible();
});
