import { expect, test } from '@playwright/test';
import { admin, api, ensureOwner, field, logIn, OWNER, PNG_1PX } from './helpers';

test.describe.configure({ mode: 'serial' });
test.beforeAll(ensureOwner);

test('done when: a product is created, photographed, stocked and published from the dashboard', async ({
  page,
}) => {
  await logIn(page, OWNER.email, OWNER.password);
  await expect(page.getByRole('heading', { name: `Karibu, ${OWNER.name}` })).toBeVisible();
  const menu = page.getByRole('navigation', { name: 'Menyu kuu' });

  // A category first.
  await menu.getByRole('link', { name: 'Makundi' }).click();
  await page.getByRole('button', { name: 'Ongeza kundi' }).click();
  let dialog = page.getByRole('dialog');
  await field(dialog, 'Jina (Kiswahili)').fill('Fulana za E2E');
  await field(dialog, 'Jina (Kiingereza)').fill('E2E Tees');
  await dialog.getByRole('button', { name: 'Hifadhi' }).click();
  await expect(page.getByRole('cell', { name: 'Fulana za E2E' })).toBeVisible();

  // The product starts as a draft.
  await menu.getByRole('link', { name: 'Bidhaa' }).click();
  await page.getByRole('link', { name: 'Bidhaa mpya' }).click();
  await field(page, 'Jina (Kiswahili)').fill('Fulana ya Simba');
  await field(page, 'Jina (Kiingereza)').fill('Lion Tee');
  await field(page, 'Kundi').selectOption({ label: 'Fulana za E2E' });
  await field(page, 'Bei (TZS)').fill('25,000');
  await page.getByRole('button', { name: 'Unda bidhaa' }).click();
  await expect(page.getByRole('heading', { name: 'Fulana ya Simba' })).toBeVisible();
  await expect(page.getByText('Rasimu', { exact: true })).toBeVisible();

  // Publishing an incomplete product is refused with the API's reason.
  await page.getByRole('button', { name: 'Chapisha' }).click();
  await expect(page.getByText(/Bado haiko tayari kuchapishwa/)).toBeVisible();

  // A colour, its photo, and two sizes.
  await page.getByRole('button', { name: 'Ongeza rangi' }).click();
  dialog = page.getByRole('dialog');
  await field(dialog, 'Jina la rangi (Kiswahili)').fill('Nyeusi');
  await field(dialog, 'Jina la rangi (Kiingereza)').fill('Black');
  await field(dialog, 'Kundi la rangi').selectOption('BLACK');
  await field(dialog, 'Msimbo wa rangi').fill('#111111');
  await dialog.getByRole('button', { name: 'Hifadhi' }).click();
  await expect(page.getByText('Rangi imeongezwa.')).toBeVisible();

  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'lion.png', mimeType: 'image/png', buffer: PNG_1PX });
  await expect(page.getByRole('img', { name: 'Picha 1' })).toBeVisible();

  await page.getByRole('button', { name: 'Ongeza saizi' }).click();
  dialog = page.getByRole('dialog');
  await dialog.getByText('M', { exact: true }).click();
  await dialog.getByText('L', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Hifadhi' }).click();
  await expect(page.getByText('Saizi zimeongezwa.')).toBeVisible();
  const rowM = page
    .getByRole('row')
    .filter({ has: page.getByRole('cell', { name: 'M', exact: true }) });
  await expect(rowM).toBeVisible();

  // Receive 5 of size M.
  await rowM.getByRole('button', { name: 'Stoku' }).click();
  dialog = page.getByRole('dialog');
  await field(dialog, 'Ngapi zimefika').fill('5');
  await field(dialog, 'Sababu').selectOption('NEW_STOCK');
  await dialog.getByRole('button', { name: 'Ongeza stoku' }).click();
  await expect(page.getByText('Stoku imeongezwa.')).toBeVisible();
  await expect(rowM.getByRole('cell').nth(6)).toHaveText('5');

  // Writing off more than is available is refused on the field.
  await rowM.getByRole('button', { name: 'Stoku' }).click();
  dialog = page.getByRole('dialog');
  await dialog.locator('[data-part=item]', { hasText: 'Ondoa' }).click();
  await field(dialog, 'Ngapi ziondolewe').fill('9');
  await field(dialog, 'Sababu').selectOption('DAMAGED');
  await dialog.getByRole('button', { name: 'Ondoa', exact: true }).click();
  await expect(dialog.getByText('Si zaidi ya 5.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Ghairi' }).click();

  // Now it publishes, and the shop sees it in stock.
  await page.getByRole('button', { name: 'Chapisha' }).click();
  await expect(page.getByText('Imechapishwa: sasa iko dukani.')).toBeVisible();
  const { products } = await api<{
    products: { edges: { node: { name: { en: string }; inStock: boolean } }[] };
  }>('{ products(first: 50) { edges { node { name { en } inStock } } } }');
  expect(products.edges.map((e) => e.node)).toContainEqual({
    name: { en: 'Lion Tee' },
    inStock: true,
  });

  // The stock history shows the change, and the low-stock list names the product (L has none).
  await menu.getByRole('link', { name: 'Stoku' }).click();
  await expect(page.getByRole('link', { name: 'Fulana ya Simba' }).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Historia' }).click();
  await expect(page.getByRole('cell', { name: 'Imepokelewa' }).first()).toBeVisible();
});

test('staff without the catalogue role see products read only; stock is closed to them', async ({
  page,
}) => {
  const { createStaff } = await import('./helpers');
  const temporary = await createStaff('printer@e2e.local', 'Juma Print', 'PRINT_OPERATOR');
  await logIn(page, 'printer@e2e.local', temporary);
  await field(page, 'Nenosiri la sasa').fill(temporary);
  await field(page, 'Nenosiri jipya').fill('Juma-New-Pass-1');
  await field(page, 'Rudia nenosiri jipya').fill('Juma-New-Pass-1');
  await page.getByRole('button', { name: 'Hifadhi nenosiri' }).click();
  const menu = page.getByRole('navigation', { name: 'Menyu kuu' });
  await expect(menu.getByRole('link', { name: 'Bidhaa' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Stoku' })).toHaveCount(0);
  await menu.getByRole('link', { name: 'Bidhaa' }).click();
  await expect(page.getByRole('link', { name: 'Bidhaa mpya' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Fulana ya Simba' }).click();
  await expect(page.getByRole('button', { name: 'Chapisha' })).toHaveCount(0);
  await expect(page.getByRole('columnheader', { name: 'Gharama' })).toHaveCount(0);
  await page.goto(admin('/stock'));
  await expect(page.getByText('Huna ruhusa ya kufungua ukurasa huu.')).toBeVisible();
});
