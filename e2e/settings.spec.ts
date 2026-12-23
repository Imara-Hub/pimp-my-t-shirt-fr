import { expect, test } from '@playwright/test';
import { admin, ensureOwner, field, logIn, OWNER, PNG_1PX, readyStaff } from './helpers';

test.beforeAll(async () => {
  await ensureOwner();
});

test('done when: a settings change appears in the audit log screen', async ({ page }) => {
  await logIn(page, OWNER.email, OWNER.password);
  await page
    .getByRole('navigation', { name: 'Menyu kuu' })
    .getByRole('link', { name: 'Mipangilio' })
    .click();
  await expect(page.getByRole('heading', { name: 'Mipangilio ya duka' })).toBeVisible();

  const hold = field(page, 'Muda wa kushikilia (dakika)');
  const before = await hold.inputValue();
  const after = before === '15' ? '20' : '15';
  // The API's limit is checked first.
  await hold.fill('90');
  await page.getByRole('button', { name: 'Hifadhi mipangilio' }).click();
  await expect(page.getByText('Si zaidi ya 60.')).toBeVisible();
  await hold.fill(after);
  await field(page, 'Simu').first().fill('0712 345 678');
  await page.getByRole('button', { name: 'Hifadhi mipangilio' }).click();
  await expect(page.getByText('Mipangilio imehifadhiwa.')).toBeVisible();
  // Saved in E.164 by the API, and shown as saved.
  await expect(field(page, 'Simu').first()).toHaveValue('+255712345678');

  // The logo is uploaded and saved at once.
  await page.locator('input[type=file]').setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: PNG_1PX,
  });
  await expect(page.getByText('Nembo imehifadhiwa.')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Nembo ya duka' })).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Menyu kuu' })
    .getByRole('link', { name: 'Kumbukumbu za mabadiliko' })
    .click();
  await page
    .getByRole('combobox', { name: 'Badiliko' })
    .selectOption({ label: 'Mipangilio imebadilishwa' });
  const row = page.getByRole('row').filter({ hasText: `${before} → ${after}` });
  await expect(row.first()).toBeVisible();
  await expect(row.first()).toContainText('holdMinutes');
  await expect(row.first()).toContainText(OWNER.name);
});

test('the owner adds a staff member: the temporary password is shown once', async ({ page }) => {
  await logIn(page, OWNER.email, OWNER.password);
  // Wait for the login to finish before opening another page.
  await expect(page.getByRole('navigation', { name: 'Menyu kuu' })).toBeVisible();
  await page.goto(admin('/staff'));
  await page.getByRole('button', { name: 'Ongeza mfanyakazi' }).click();
  const dialog = page.getByRole('dialog');
  await field(dialog, 'Jina').fill('Rehema Manager');
  await field(dialog, 'Barua pepe').fill(`rehema-${Date.now()}@e2e.local`);
  await field(dialog, 'Kazi').selectOption({ label: 'Meneja' });
  await dialog.getByRole('button', { name: 'Fungua akaunti' }).click();
  const shown = page.getByRole('alertdialog');
  await expect(shown.getByText('Nenosiri la muda la Rehema Manager')).toBeVisible();
  await expect(shown.getByText('Linaonyeshwa sasa tu.', { exact: false })).toBeVisible();
  await shown.getByRole('button', { name: 'Funga' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);

  const row = page.getByRole('row').filter({ hasText: 'Rehema Manager' }).first();
  await row.getByRole('button', { name: 'Zima' }).click();
  await expect(row.getByText('Imezimwa')).toBeVisible();
  await row.getByRole('button', { name: 'Washa' }).click();
  await expect(row.getByText('Hai', { exact: true })).toBeVisible();
});

test('managers manage delivery zones; order staff only read them', async ({ page }) => {
  await readyStaff('manager@e2e.local', 'Musa Manager', 'MANAGER', 'Manager-New-Pass-1');
  await logIn(page, 'manager@e2e.local', 'Manager-New-Pass-1');
  const menu = page.getByRole('navigation', { name: 'Menyu kuu' });
  await expect(menu.getByRole('link', { name: 'Mipangilio' })).toHaveCount(0);
  await expect(menu.getByRole('link', { name: 'Wafanyakazi' })).toHaveCount(0);
  await menu.getByRole('link', { name: 'Maeneo ya usafirishaji' }).click();
  await page.getByRole('button', { name: 'Ongeza eneo' }).click();
  const dialog = page.getByRole('dialog');
  const zone = `Sinza ${Date.now() % 100000}`;
  await field(dialog, 'Eneo (Kiswahili)').fill(zone);
  await field(dialog, 'Eneo (Kiingereza)').fill(zone);
  await field(dialog, 'Ada (TSh)').fill('5,000');
  await field(dialog, 'Kuanzia (siku)').fill('3');
  await field(dialog, 'Hadi (siku)').fill('1');
  await dialog.getByRole('button', { name: 'Hifadhi' }).click();
  await expect(dialog.getByText('Angalau 3.')).toBeVisible();
  await field(dialog, 'Hadi (siku)').fill('4');
  await dialog.getByRole('button', { name: 'Hifadhi' }).click();
  await expect(dialog).toHaveCount(0);
  const row = page.getByRole('row').filter({ hasText: zone });
  await expect(row).toContainText('5,000');
  await expect(row).toContainText('Siku 3-4');

  await readyStaff('clerk@e2e.local', 'Neema Clerk', 'ORDER_STAFF', 'Clerk-New-Pass-1');
  // Another person on the same browser: a fresh login (the session lives in a cookie and memory).
  await page.context().clearCookies();
  await logIn(page, 'clerk@e2e.local', 'Clerk-New-Pass-1');
  await expect(page.getByRole('navigation', { name: 'Menyu kuu' })).toBeVisible();
  await page.goto(admin('/delivery'));
  await expect(page.getByRole('row').filter({ hasText: zone })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ongeza eneo' })).toHaveCount(0);
  await page.goto(admin('/audit'));
  await expect(page.getByText('Huna ruhusa ya kufungua ukurasa huu.')).toBeVisible();
});
