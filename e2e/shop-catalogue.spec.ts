import { expect, test, type Page } from '@playwright/test';
import { api, ensureOwner, ownerToken } from './helpers';
import { sellableShirt } from './shop';

/** The storefront (Feature 9): products made through the API, then opened as a buyer would. */

test.beforeAll(async () => {
  await ensureOwner();
});

async function slugOf(productId: string): Promise<{ slug: string; category: string }> {
  const { catalogueProduct } = await api<{
    catalogueProduct: { slug: string; category: { slug: string } };
  }>(
    'query ($id: ID!) { catalogueProduct(id: $id) { slug category { slug } } }',
    { id: productId },
    await ownerToken(),
  );
  return { slug: catalogueProduct.slug, category: catalogueProduct.category.slug };
}

async function setStatus(productId: string, status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED') {
  await api(
    'mutation ($id: ID!, $s: ProductStatus!) { setProductStatus(id: $id, status: $s) { id } }',
    { id: productId, s: status },
    await ownerToken(),
  );
}

const card = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(name) });

test('done when: a draft never appears in lists, search, its category or its own link', async ({
  page,
}) => {
  const tag = String(Date.now() % 1_000_000);
  const shown = await sellableShirt(`Simba ${tag}`, 20_000, 5);
  const hidden = await sellableShirt(`Rasimu ${tag}`, 18_000, 5);
  const hiddenLink = await slugOf(hidden.productId);
  await setStatus(hidden.productId, 'DRAFT');
  const shownLink = await slugOf(shown.productId);

  await page.goto(`/sw/products?q=${tag}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(tag);
  await expect(card(page, `Simba ${tag}`)).toBeVisible();
  await expect(card(page, `Rasimu ${tag}`)).toHaveCount(0);

  await page.goto(`/sw/c/${shownLink.category}`);
  await expect(card(page, `Simba ${tag}`)).toBeVisible();
  await page.goto(`/sw/c/${hiddenLink.category}`);
  await expect(page.getByText('Hatukupata bidhaa zinazolingana.')).toBeVisible();

  const response = await page.goto(`/sw/products/${hiddenLink.slug}`);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Ukurasa haupatikani' })).toBeVisible();

  // Published again, it is back (the pages are never cached).
  await setStatus(hidden.productId, 'PUBLISHED');
  const back = await page.goto(`/sw/products/${hiddenLink.slug}`);
  expect(back?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: `Rasimu ${tag}` })).toBeVisible();
});

test('an old product link opens the product at its new address', async ({ page }) => {
  const tag = String(Date.now() % 1_000_000);
  const shirt = await sellableShirt(`Bongo ${tag}`, 21_000, 3);
  const { slug: oldSlug } = await slugOf(shirt.productId);
  await api(
    'mutation ($id: ID!, $input: UpdateProductInput!) { updateProduct(id: $id, input: $input) { id } }',
    { id: shirt.productId, input: { slug: `bongo-mpya-${tag}` } },
    await ownerToken(),
  );
  await page.goto(`/sw/products/${oldSlug}`);
  await expect(page).toHaveURL(new RegExp(`/sw/products/bongo-mpya-${tag}$`));
  await expect(page.getByRole('heading', { level: 1, name: `Bongo ${tag}` })).toBeVisible();
});

test('product page: colour and size choice with the API price, never a stock number', async ({
  page,
}) => {
  const tag = String(Date.now() % 1_000_000);
  const shirt = await sellableShirt(`Kitenge ${tag}`, 23_000, 2);
  const { slug } = await slugOf(shirt.productId);
  await page.goto(`/sw/products/${slug}`);
  await expect(page.getByText('23,000 TSh').first()).toBeVisible();
  await expect(page.getByText('Rangi: Nyeusi')).toBeVisible();
  // Its only size is chosen for the buyer. Two left: "few left" (3 is the shop's low-stock
  // level), never the number.
  await expect(page.getByRole('radio', { name: 'L', exact: true })).toBeChecked();
  await expect(page.getByText('Zimebaki chache')).toBeVisible();
  await expect(page.getByText(/\b2\b.*(zimebaki|left)/i)).toHaveCount(0);

  // A link with a colour opens that colour; the same page in English keeps product and colour.
  await page.goto(`/sw/products/${slug}?colour=${shirt.colourId}`);
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(new RegExp(`/en/products/${slug}\\?colour=${shirt.colourId}$`));
  await expect(page.getByText('Colour: Black')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'You are here' })).toContainText('Home');
  // Review fix: texts drawn in the browser switched too (they stayed in Swahili), and the page's
  // language with them.
  await expect(page.getByRole('group', { name: 'Language' }).first()).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('filters and sorting are kept in the address and change the list', async ({ page }) => {
  const tag = String(Date.now() % 1_000_000);
  const shirt = await sellableShirt(`Pwani ${tag}`, 19_000, 4);
  await page.goto(`/sw/products?q=${tag}`);
  const filters = page.getByRole('complementary', { name: 'Chuja' });

  await filters.getByRole('checkbox', { name: 'Nyekundu' }).click();
  await expect(page).toHaveURL(/colour=RED/);
  await expect(page.getByText('Hatukupata bidhaa zinazolingana.')).toBeVisible();

  await filters.getByRole('checkbox', { name: 'Nyekundu' }).click();
  await filters.getByRole('checkbox', { name: 'Nyeusi' }).click();
  await expect(page).toHaveURL(/colour=BLACK/);
  await expect(card(page, `Pwani ${tag}`)).toBeVisible();

  await page.getByRole('combobox', { name: 'Panga kwa' }).selectOption('PRICE_HIGH_LOW');
  await expect(page).toHaveURL(/sort=PRICE_HIGH_LOW/);
  await expect(page).toHaveURL(/q=/);
  await expect(card(page, `Pwani ${tag}`)).toBeVisible();

  // Unknown values in a shared link are ignored, never an error page.
  const odd = await page.goto(`/sw/products?q=${tag}&size=XS&sort=CHEAP&min=abc`);
  expect(odd?.status()).toBe(200);
  await expect(card(page, `Pwani ${tag}`)).toBeVisible();

  // An old link with a category keeps it when a filter is ticked.
  const { category } = await slugOf(shirt.productId);
  await page.goto(`/sw/products?category=${category}`);
  await filters.getByRole('checkbox', { name: 'Nyeusi' }).click();
  await expect(page).toHaveURL(new RegExp(`category=${category}&colour=BLACK`));
  await expect(card(page, `Pwani ${tag}`)).toBeVisible();
});

test('a link without a language opens the Swahili shop; unknown pages are 404', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/sw$/);
  const missing = await page.goto('/sw/pages/haipo');
  expect(missing?.status()).toBe(404);
  const robots = await page.request.get('/robots.txt');
  expect(await robots.text()).not.toContain('e2e-staff');
});

test('glass top bar: hides while scrolling down, comes back up; "More" holds the links that do not fit', async ({
  page,
}) => {
  // Enough categories (each shirt brings its own) that they cannot all fit in the bar.
  for (let i = 0; i < 4; i++) await sellableShirt(`Bar ${Date.now() % 1_000_000}-${i}`, 15_000, 1);
  await page.setViewportSize({ width: 1024, height: 700 });
  await page.goto('/sw/products');
  const bar = page.locator('#shop-top-bar');
  const nav = page.getByRole('navigation', { name: 'Menyu ya duka' });
  await expect(nav.getByRole('link', { name: 'Bidhaa zote' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  // Every link is either in the bar or under "More", never cut off and never missing.
  await page.getByRole('button', { name: 'Zaidi', exact: true }).click();
  const inMenu = await page.getByRole('menuitem').count();
  const inBar = await nav.locator('li a:not([aria-hidden])').count();
  expect(inMenu).toBeGreaterThan(0);
  expect(inMenu + inBar).toBe(await nav.locator('li a').count());
  await page.keyboard.press('Escape');
  // While it holds keyboard focus the bar stays (focus went back to "More"): move focus away.
  await page.mouse.wheel(0, 900);
  await expect.poll(async () => (await bar.boundingBox())!.y).toBeGreaterThanOrEqual(0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.mouse.wheel(0, 300);
  await expect
    .poll(async () => (await bar.boundingBox())!.y + (await bar.boundingBox())!.height)
    .toBeLessThanOrEqual(0);
  await page.mouse.wheel(0, -200);
  await expect.poll(async () => (await bar.boundingBox())!.y).toBeGreaterThanOrEqual(0);
});

test('phone: the search button opens the search field, ready to type', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/sw');
  await page.getByRole('button', { name: 'Fungua utafutaji' }).click();
  await expect(page.getByRole('searchbox', { name: 'Tafuta dukani' })).toBeFocused();
  await page.keyboard.type('simba');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/sw\/products\?q=simba/);
});
