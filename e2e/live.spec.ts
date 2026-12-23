import { expect, test, type Page } from '@playwright/test';
import { admin, ensureOwner, field, logIn, OWNER } from './helpers';
import { sellableShirt } from './shop';

test.beforeAll(async () => {
  await ensureOwner();
});

async function newSession(page: Page, title: string, product: string, livePrice: string) {
  await page.goto(admin('/live/new'));
  await field(page, 'Kichwa (Kiswahili)').fill(title);
  await field(page, 'Kichwa (Kiingereza)').fill(title);
  await field(page, 'Tafuta bidhaa').fill(product);
  await page.getByRole('combobox', { name: 'Bidhaa 1' }).selectOption({ label: product });
  await field(page, 'Bei ya live (TSh)').fill(livePrice);
  await field(page, 'Kikomo kwa kila mnunuzi').fill('2');
  await page.getByRole('button', { name: 'Unda kipindi' }).click();
  await expect(page.getByText('Kipindi cha live kimeundwa.')).toBeVisible();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
}

test('done when: only one session can be live, and the screen shows the API refusal', async ({
  page,
}) => {
  const tag = Date.now() % 100000;
  const shirt = `Live Tee ${tag}`;
  await sellableShirt(shirt, 25000, 10);
  await logIn(page, OWNER.email, OWNER.password);
  await expect(page.getByRole('navigation', { name: 'Menyu kuu' })).toBeVisible();

  // The live price must be at least 1 TZS (the browser checks first, like the API).
  await page.goto(admin('/live/new'));
  await field(page, 'Bei ya live (TSh)').fill('0');
  await page.getByRole('button', { name: 'Unda kipindi' }).click();
  await expect(page.getByText('Angalau 1.')).toBeVisible();

  await newSession(page, `Live A ${tag}`, shirt, '19,000');
  const first = page.url();
  await expect(page.getByRole('textbox', { name: 'Kiungo cha live' })).toHaveValue(
    /\/l\/[A-Z0-9]+$/,
  );
  await page.getByRole('button', { name: 'Anza live' }).click();
  await expect(page.getByText('Kipindi kiko live.')).toBeVisible();
  await expect(page.getByText('Inaendelea sasa').first()).toBeVisible();
  // While live only "end" is offered.
  await expect(page.getByRole('button', { name: 'Anza live' })).toHaveCount(0);

  await newSession(page, `Live B ${tag}`, shirt, '18,000');
  await page.getByRole('button', { name: 'Anza live' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Live nyingine inaendelea tayari. Imalize kwanza.' }),
  ).toBeVisible();
  await expect(page.getByText('Rasimu').first()).toBeVisible();

  // End the first one: then the second can start.
  const second = page.url();
  await page.goto(first);
  await page.getByRole('button', { name: 'Maliza live' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Maliza live' }).click();
  await expect(page.getByText('Kipindi kimeisha.')).toBeVisible();
  await expect(
    page.getByText('Kipindi hiki kimeisha na hakiwezi kubadilishwa tena.'),
  ).toBeVisible();
  await page.goto(second);
  await page.getByRole('button', { name: 'Anza live' }).click();
  await expect(page.getByText('Kipindi kiko live.')).toBeVisible();

  // A price change while live is saved for the next checkout.
  await field(page, 'Bei ya live (TSh)').fill('17,500');
  await page.getByRole('button', { name: 'Hifadhi mabadiliko' }).click();
  await expect(
    page.getByText('Imehifadhiwa. Bei mpya zinatumika kwa malipo yanayofuata.'),
  ).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: shirt })).toContainText('17,500');

  // Leave nothing live for other tests.
  await page.getByRole('button', { name: 'Maliza live' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Maliza live' }).click();
  await expect(page.getByText('Kipindi kimeisha.')).toBeVisible();
});
