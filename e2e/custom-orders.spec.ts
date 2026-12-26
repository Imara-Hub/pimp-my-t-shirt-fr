import { expect, test } from '@playwright/test';
import { ensureOwner, field, logIn, PNG_1PX, readyStaff } from './helpers';
import { approveCustomQuote, payCustomDeposit, sellableShirt, submitCustomOrder } from './shop';

test.beforeAll(async () => {
  await ensureOwner();
});

test('done when: printing cannot start before the deposit, and the screen says why', async ({
  page,
}) => {
  const tag = Date.now() % 100000;
  const shirt = await sellableShirt(`Custom Tee ${tag}`, 15000, 10);
  const buyer = { name: `Zawadi ${tag}`, phone: `0754${String(tag).padStart(6, '0')}` };
  const publicCode = await submitCustomOrder(shirt, buyer, 2);

  await readyStaff('manager@e2e.local', 'Musa Manager', 'MANAGER', 'Manager-New-Pass-1');
  await logIn(page, 'manager@e2e.local', 'Manager-New-Pass-1');
  await page
    .getByRole('navigation', { name: 'Menyu kuu' })
    .getByRole('link', { name: 'Oda maalum' })
    .click();
  await page.getByRole('searchbox').fill(buyer.phone);
  await page.getByRole('article').filter({ hasText: buyer.name }).getByRole('link').click();
  await expect(page.getByText('Inasubiri bei').first()).toBeVisible();

  // Quote with a private preview.
  await page.getByRole('button', { name: 'Tuma bei' }).click();
  const dialog = page.getByRole('dialog');
  await field(dialog, 'Fulana, kila moja (TSh)').fill('15,000');
  await field(dialog, 'Uchapishaji, kila moja (TSh)').fill('10,000');
  await field(dialog, 'Ada ya muundo (TSh)').fill('5,000');
  await dialog
    .locator('input[type=file]')
    .setInputFiles({ name: 'preview.png', mimeType: 'image/png', buffer: PNG_1PX });
  await dialog.getByRole('button', { name: 'Tuma bei' }).click();
  await expect(page.getByText('Bei imetumwa kwa mnunuzi.')).toBeVisible();
  // 2 x (15,000 + 10,000) + 5,000, worked out by the server.
  await expect(page.getByText('55,000').first()).toBeVisible();

  // The buyer approves, choosing the deposit, but has not paid it.
  await approveCustomQuote(publicCode, buyer.phone, 1);
  await page.reload();
  await expect(page.getByText('Imekubaliwa').first()).toBeVisible();
  await expect(
    page.getByText('Uchapishaji unaweza kuanza mnunuzi akishalipa malipo ya awali.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Anza kuchapisha' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Malipo ya awali bado hayajalipwa.' }),
  ).toBeVisible();

  // Once the deposit is paid, printing starts, then finishes.
  await payCustomDeposit(publicCode, buyer.phone);
  await page.reload();
  await expect(
    page.getByText('Uchapishaji unaweza kuanza mnunuzi akishalipa malipo ya awali.'),
  ).toHaveCount(0);
  await expect(page.getByRole('link', { name: /^Oda W-/ })).toBeVisible();
  await page.getByRole('button', { name: 'Anza kuchapisha' }).click();
  await expect(page.getByText('Uchapishaji umeanza. Fulana zimetoka kwenye stoku.')).toBeVisible();
  await page.getByRole('button', { name: 'Uchapishaji umekamilika' }).click();
  await expect(page.getByText('Imechapishwa: sasa inaweza kufungashwa.')).toBeVisible();
  // The quote cannot change once paid.
  await expect(page.getByRole('button', { name: 'Bei mpya' })).toHaveCount(0);

  // The design downloads through a short-lived signed link; the page stays open.
  const [design] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Pakua muundo' }).click(),
  ]);
  expect(design.suggestedFilename()).toContain('design');
  await expect(page.getByRole('heading', { name: /Oda maalum C-/ })).toBeVisible();
});
