import { expect, test } from '@playwright/test';
import { api, ensureOwner, field, logIn, OWNER, PNG_1PX } from './helpers';

test.beforeAll(async () => {
  await ensureOwner();
});

const png = (name: string) => ({ name, mimeType: 'image/png', buffer: PNG_1PX });

test('done when: images and texts the admin saves are what the shop API shows', async ({
  page,
}) => {
  const tag = String(Date.now() % 1_000_000);
  await logIn(page, OWNER.email, OWNER.password);
  const menu = page.getByRole('navigation', { name: 'Menyu kuu' });

  // A category with its image and description.
  await menu.getByRole('link', { name: 'Makundi', exact: true }).click();
  await page.getByRole('button', { name: 'Ongeza kundi' }).click();
  let dialog = page.getByRole('dialog');
  await field(dialog, 'Jina (Kiswahili)').fill(`Fulana ${tag}`);
  await field(dialog, 'Jina (Kiingereza)').fill(`Tees ${tag}`);
  await field(dialog, 'Maelezo mafupi (Kiswahili)').fill('Fulana laini');
  await field(dialog, 'Maelezo mafupi (Kiingereza)').fill('Soft tees');
  await dialog.getByLabel('Picha ya kundi: Chagua picha').setInputFiles(png('cat.png'));
  await dialog.getByRole('button', { name: 'Hifadhi', exact: true }).click();
  await expect(page.getByText('Kundi limeongezwa.')).toBeVisible();

  // A banner that links into the shop.
  await menu.getByRole('link', { name: 'Kurasa za duka' }).click();
  await page.getByRole('button', { name: 'Ongeza bango' }).click();
  dialog = page.getByRole('dialog');
  // Saving without the wide image is refused on the field.
  await field(dialog, 'Kichwa (Kiswahili)').fill(`Ofa ${tag}`);
  await field(dialog, 'Kichwa (Kiingereza)').fill(`Sale ${tag}`);
  await field(dialog, 'Maandishi ya kitufe (Kiswahili)').fill('Nunua');
  await field(dialog, 'Maandishi ya kitufe (Kiingereza)').fill('Shop');
  await field(dialog, 'Kiungo cha kitufe').fill('//evil.example');
  await dialog.getByRole('button', { name: 'Hifadhi', exact: true }).click();
  await expect(dialog.getByText('Chagua picha.')).toBeVisible();
  await expect(dialog.getByText(/Njia ya duka inayoanza na \//)).toBeVisible();
  await field(dialog, 'Kiungo cha kitufe').fill('/products');
  await dialog.getByLabel('Picha pana: Chagua picha').setInputFiles(png('wide.png'));
  await dialog.getByRole('button', { name: 'Hifadhi', exact: true }).click();
  await expect(page.getByText('Bango limeongezwa.')).toBeVisible();
  const bannerRow = page.getByRole('row').filter({ hasText: `Ofa ${tag}` });
  await expect(bannerRow.getByText('Inaonekana')).toBeVisible();

  // The About page, published with an image.
  await page.getByRole('tab', { name: 'Kurasa za taarifa' }).click();
  await page.getByRole('link', { name: 'Kuhusu sisi' }).click();
  await field(page, 'Kichwa cha ukurasa (Kiswahili)').fill(`Kuhusu ${tag}`);
  await field(page, 'Kichwa cha ukurasa (Kiingereza)').fill(`About ${tag}`);
  await field(page, 'Maandishi (Kiswahili)').fill('Tunachapisha fulana Dar es Salaam.');
  await field(page, 'Maandishi (Kiingereza)').fill('We print tees in Dar es Salaam.');
  await page.getByLabel('Picha: Chagua picha').setInputFiles(png('about.png'));
  await page.getByText('Imechapishwa dukani').click();
  await page.getByRole('button', { name: 'Hifadhi ukurasa' }).click();
  await expect(page.getByText('Ukurasa umehifadhiwa.')).toBeVisible();

  // What the shop sees (no token).
  const shop = await api<{
    categories: {
      name: { en: string };
      description: { en: string } | null;
      imageUrl: string | null;
    }[];
    homeBanners: { title: { en: string }; link: string | null; imageUrl: string }[];
    infoPage: {
      title: { en: string };
      imageUrl: string | null;
      sections: { body: { en: string } }[];
    } | null;
  }>(`{
    categories { name { en } description { en } imageUrl }
    homeBanners { title { en } link imageUrl }
    infoPage(key: ABOUT) { title { en } imageUrl sections { body { en } } }
  }`);
  const category = shop.categories.find((c) => c.name.en === `Tees ${tag}`);
  expect(category?.description?.en).toBe('Soft tees');
  expect(category?.imageUrl).toMatch(/\.webp$/);
  const banner = shop.homeBanners.find((b) => b.title.en === `Sale ${tag}`);
  expect(banner).toMatchObject({ link: '/products' });
  expect(banner?.imageUrl).toMatch(/\.webp$/);
  expect(shop.infoPage?.title.en).toBe(`About ${tag}`);
  expect(shop.infoPage?.sections[0]?.body.en).toBe('We print tees in Dar es Salaam.');
  expect(shop.infoPage?.imageUrl).toMatch(/\.webp$/);

  // Deleting the banner takes it off the shop.
  await page.getByRole('link', { name: 'Rudi kwenye kurasa za duka' }).click();
  await bannerRow.getByRole('button', { name: 'Futa' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Futa' }).click();
  await expect(page.getByText('Bango limefutwa.')).toBeVisible();
  const after = await api<{ homeBanners: { title: { en: string } }[] }>(
    `{ homeBanners { title { en } } }`,
  );
  expect(after.homeBanners.some((b) => b.title.en === `Sale ${tag}`)).toBe(false);
});

test('the dashboard home shows what needs doing, each count linking to its list', async ({
  page,
}) => {
  await logIn(page, OWNER.email, OWNER.password);
  const todo = page.getByRole('region', { name: 'Kazi za kufanya' });
  await expect(todo).toBeVisible();
  await expect(page.getByRole('region', { name: 'Leo' })).toBeVisible();
  await todo.getByRole('link', { name: 'Za kufungasha' }).click();
  await expect(page).toHaveURL(/\/orders\?status=CONFIRMED$/);
  await expect(field(page, 'Hali')).toHaveValue('CONFIRMED');
});
