import { expect, test } from '@playwright/test';
import { api, ensureOwner, field, ownerToken } from './helpers';
import { sellableShirt } from './shop';

test.beforeAll(ensureOwner);

test('a buyer adds a shirt, picks pickup, pays at the shop and confirms the SMS code', async ({
  page,
}) => {
  const name = `Fulana ya Kulipa ${Date.now()}`;
  const shirt = await sellableShirt(name, 25000, 3);
  const { catalogueProduct } = await api<{ catalogueProduct: { slug: string } }>(
    'query ($id: ID!) { catalogueProduct(id: $id) { slug } }',
    { id: shirt.productId },
    await ownerToken(),
  );
  const phone = `0712${String(Date.now()).slice(-6)}`;

  // The product page: one size, chosen already; the price is the API's.
  await page.goto(`/sw/products/${catalogueProduct.slug}`);
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Ongeza kikapuni' }).click();
  await page.getByRole('link', { name: 'Nenda kikapuni' }).click();

  // The cart: pickup at the shop, then on to checkout.
  await expect(page.getByRole('heading', { name: 'Kikapu', level: 1 })).toBeVisible();
  // The choice shows once the API has saved it on the cart.
  const pickup = page.getByRole('radio', { name: /Chukua dukani/ });
  await pickup.click();
  await expect(pickup).toBeChecked();
  await expect(page.getByText('Bure').first()).toBeVisible();
  await page.getByRole('link', { name: 'Endelea kulipa' }).click();

  // Checkout: the buyer's details and paying at pickup.
  await field(page, 'Jina kamili').fill('Neema Kulipa');
  await field(page, 'Namba ya simu').fill(phone);
  const payAtPickup = page.getByRole('radio', { name: /Lipa unapochukua dukani/ });
  await payAtPickup.click();
  await expect(payAtPickup).toBeChecked();
  await page.getByRole('button', { name: 'Weka oda' }).click();

  // The SMS code (the e2e API keeps it in its dev inbox) confirms the order.
  await expect(page.getByRole('heading', { name: 'Thibitisha namba yako' })).toBeVisible();
  const { devSmsInbox } = await api<{ devSmsInbox: { text: string }[] }>(
    'query ($phone: String!) { devSmsInbox(phone: $phone) { text } }',
    { phone },
  );
  const code = devSmsInbox.map((s) => /\b(\d{6})\b/.exec(s.text)?.[1]).find(Boolean);
  expect(code).toBeTruthy();
  await field(page, 'Weka namba uliyotumiwa kwa SMS').fill(code!);
  await page.getByRole('button', { name: 'Thibitisha oda' }).click();
  await expect(page.getByRole('heading', { name: 'Asante! Oda imepokelewa' })).toBeVisible();

  // The cart is gone after the order.
  await page.goto('/sw/cart');
  await expect(page.getByText('Kikapu chako ni kitupu')).toBeVisible();
});
