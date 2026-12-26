import { expect, test } from '@playwright/test';
import { ensureOwner, field, logIn, OWNER } from './helpers';

test.beforeAll(async () => {
  await ensureOwner();
});

test('discount codes: create, the API refusing a taken code, switch off', async ({ page }) => {
  const code = `KARIBU${Date.now() % 100000}`;
  await logIn(page, OWNER.email, OWNER.password);
  await page
    .getByRole('navigation', { name: 'Menyu kuu' })
    .getByRole('link', { name: 'Namba za punguzo' })
    .click();

  const open = async () => {
    await page.getByRole('button', { name: 'Namba mpya ya punguzo' }).click();
    return page.getByRole('dialog');
  };
  let dialog = await open();
  await field(dialog, 'Namba').fill(code.toLowerCase());
  await field(dialog, 'Aina').selectOption({ label: 'Asilimia ya bidhaa' });
  await field(dialog, 'Asilimia (1-100)').fill('150');
  await dialog.getByRole('button', { name: 'Hifadhi' }).click();
  await expect(dialog.getByText('Si zaidi ya 100.')).toBeVisible();
  await field(dialog, 'Asilimia (1-100)').fill('10');
  await field(dialog, 'Matumizi kwa kila namba ya simu').fill('1');
  await dialog.getByRole('button', { name: 'Hifadhi' }).click();
  await expect(page.getByText('Namba ya punguzo imeundwa.')).toBeVisible();
  const row = page.getByRole('article', { name: code, exact: true });
  await expect(row).toContainText('10 %');

  // The same code again: the API refuses it, and the refusal is shown under the code.
  dialog = await open();
  await field(dialog, 'Namba').fill(code);
  await field(dialog, 'Aina').selectOption({ label: 'Kiasi maalum' });
  await field(dialog, 'Kiasi (TSh)').fill('5,000');
  await dialog.getByRole('button', { name: 'Hifadhi' }).click();
  await expect(dialog.getByText('Namba hii tayari inatumika.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Ghairi' }).click();

  await row.getByRole('button', { name: 'Zima' }).click();
  await expect(page.getByText(`${code} imezimwa.`)).toBeVisible();
  await expect(row.getByText('Imezimwa')).toBeVisible();
});
