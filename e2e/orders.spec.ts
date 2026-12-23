import { expect, test } from '@playwright/test';
import { admin, api, ensureOwner, field, logIn, OWNER, ownerToken, readyStaff } from './helpers';
import { placePickupOrder, sellableShirt } from './shop';

test.beforeAll(async () => {
  await ensureOwner();
});

test('done when: only the allowed status changes are offered, and a refusal is shown', async ({
  page,
}) => {
  const shirt = await sellableShirt('Fulana ya Oda', 30000, 5);
  const order = await placePickupOrder(shirt.variantId, { name: 'Asha Juma', phone: '0712000101' });

  await logIn(page, OWNER.email, OWNER.password);
  await page
    .getByRole('navigation', { name: 'Menyu kuu' })
    .getByRole('link', { name: 'Oda', exact: true })
    .click();
  await page.getByRole('link', { name: order.number }).click();
  await expect(page.getByRole('heading', { name: `Oda ${order.number}` })).toBeVisible();

  const button = (name: string) => page.getByRole('button', { name, exact: true });
  // A confirmed pickup order: pack it or cancel it. No shipping or delivery steps.
  await expect(button('Imefungashwa')).toBeVisible();
  await expect(button('Ghairi oda')).toBeVisible();
  for (const never of ['Tuma', 'Imefikishwa', 'Tayari kuchukuliwa', 'Imechukuliwa']) {
    await expect(button(never)).toHaveCount(0);
  }

  await button('Imefungashwa').click();
  await expect(button('Tayari kuchukuliwa')).toBeVisible();
  await expect(button('Imefungashwa')).toHaveCount(0);
  await button('Tayari kuchukuliwa').click();

  // Handing over before the money is in: the API refuses and the screen says why.
  await button('Imechukuliwa').click();
  await expect(page.getByRole('alert').filter({ hasText: 'Bado haijalipwa yote.' })).toBeVisible();

  await button('Rekodi malipo').click();
  const dialog = page.getByRole('dialog');
  await expect(field(dialog, 'Kiasi (TSh)')).toHaveValue('30000');
  await field(dialog, 'Njia').selectOption({ label: 'Pesa kwa simu' });
  await dialog.getByRole('button', { name: 'Rekodi' }).click();
  // Mobile money needs its transaction id (checked before the API is asked).
  await expect(dialog.getByText('Angalau herufi 3.')).toBeVisible();
  await field(dialog, 'Namba ya muamala').fill('MP-77881');
  await dialog.getByRole('button', { name: 'Rekodi' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('MP-77881')).toBeVisible();

  await button('Imechukuliwa').click();
  // Picked up: the end of the flow, nothing more to offer.
  await expect(page.getByText('Imechukuliwa', { exact: true }).first()).toBeVisible();
  await expect(button('Imechukuliwa')).toHaveCount(0);
  await expect(button('Ghairi oda')).toHaveCount(0);
  await expect(button('Rekodi malipo')).toHaveCount(0);
});

test('cancelling needs a reason and gives the shirts back to the shelf', async ({ page }) => {
  const shirt = await sellableShirt('Fulana ya Kughairi', 20000, 2);
  const order = await placePickupOrder(
    shirt.variantId,
    { name: 'Baraka Ally', phone: '0712000202' },
    2,
  );

  await logIn(page, OWNER.email, OWNER.password);
  await page.goto(admin(`/orders/${order.id}`));
  await page.getByRole('button', { name: 'Ghairi oda', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Ghairi oda' }).click();
  await expect(dialog.getByText('Jaza sehemu hii.')).toBeVisible();
  await field(dialog, 'Sababu').fill('Mnunuzi amebadilisha mawazo');
  await dialog.getByRole('button', { name: 'Ghairi oda' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Sababu ya kughairi: Mnunuzi amebadilisha mawazo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Imefungashwa', exact: true })).toHaveCount(0);

  const { catalogueProduct } = await api<{
    catalogueProduct: { variants: { id: string; available: number }[] };
  }>(
    'query ($id: ID!) { catalogueProduct(id: $id) { variants { id available } } }',
    { id: shirt.productId },
    await ownerToken(),
  );
  expect(catalogueProduct.variants.find((v) => v.id === shirt.variantId)?.available).toBe(2);
});

test('order staff process orders but cannot cancel; they find buyers by phone', async ({
  page,
}) => {
  const shirt = await sellableShirt('Fulana ya Mhudumu', 15000, 3);
  const order = await placePickupOrder(shirt.variantId, {
    name: 'Zawadi Said',
    phone: '0712000303',
  });
  await readyStaff('clerk@e2e.local', 'Neema Clerk', 'ORDER_STAFF', 'Clerk-New-Pass-1');

  await logIn(page, 'clerk@e2e.local', 'Clerk-New-Pass-1');
  const menu = page.getByRole('navigation', { name: 'Menyu kuu' });
  await expect(menu.getByRole('link', { name: 'Oda', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Marejesho' })).toHaveCount(0);

  await page.goto(admin(`/orders/${order.id}`));
  await expect(page.getByRole('button', { name: 'Imefungashwa', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ghairi oda', exact: true })).toHaveCount(0);
  // Cost is for owners and managers only.
  await expect(page.getByRole('columnheader', { name: 'Gharama' })).toHaveCount(0);

  await menu.getByRole('link', { name: 'Wateja' }).click();
  await page.getByRole('searchbox').fill('+255712000303');
  await page.getByRole('link', { name: 'Zawadi Said' }).click();
  await expect(page.getByRole('link', { name: order.number })).toBeVisible();

  await page.goto(admin('/refunds'));
  await expect(page.getByText('Huna ruhusa ya kufungua ukurasa huu.')).toBeVisible();
});
