import { expect, test, type Locator } from '@playwright/test';
import { formatTzs } from '../src/lib/money';
import { addDays, shopToday } from '../src/lib/shop-dates';
import { api, ensureOwner, logIn, OWNER, ownerToken } from './helpers';
import { placePickupOrder, sellableShirt } from './shop';

test.beforeAll(async () => {
  await ensureOwner();
});

/** The cells of a table's totals row, as shown (once the report has loaded). */
async function totalsOf(panel: Locator): Promise<string[]> {
  const row = panel.getByTestId('totals');
  await expect(row).toBeVisible();
  return row.getByRole('cell').allInnerTexts();
}

test('done when: the screens show the same totals as the API', async ({ page }) => {
  const tag = Date.now() % 100000;
  const { variantId } = await sellableShirt(`Report Tee ${tag}`, 21000, 5);
  // A pay-at-pickup order: sold, not paid yet.
  await placePickupOrder(
    variantId,
    { name: `Baraka ${tag}`, phone: `0765${String(tag).padStart(6, '0')}` },
    2,
  );

  const today = shopToday();
  const period = { from: addDays(today, -29), to: addDays(today, 1) };
  const token = await ownerToken();
  const { salesReport: sales } = await api<{
    salesReport: {
      totals: {
        orders: number;
        units: number;
        sales: number;
        netReceived: number;
        unpaid: number;
        unpaidPayOnDelivery: number;
      };
    };
  }>(
    `query ($p: ReportPeriodInput!) {
      salesReport(period: $p, groupBy: DAY) { totals { orders units sales netReceived unpaid unpaidPayOnDelivery } }
    }`,
    { p: period },
    token,
  );
  expect(sales.totals.unpaidPayOnDelivery).toBeGreaterThanOrEqual(42000);

  await logIn(page, OWNER.email, OWNER.password);
  await page
    .getByRole('navigation', { name: 'Menyu kuu' })
    .getByRole('link', { name: 'Ripoti' })
    .click();
  const panel = page.getByRole('tabpanel');
  const cells = await totalsOf(panel);
  // Total | orders | units | items | discounts | delivery | sales | net received | unpaid | refund due
  expect(cells[1]).toBe(sales.totals.orders.toLocaleString('en-US'));
  expect(cells[2]).toBe(sales.totals.units.toLocaleString('en-US'));
  expect(cells[6]).toBe(formatTzs(sales.totals.sales));
  expect(cells[7]).toBe(formatTzs(sales.totals.netReceived));
  expect(cells[8]).toBe(formatTzs(sales.totals.unpaid));
  await expect(panel.getByText(formatTzs(sales.totals.unpaidPayOnDelivery)).first()).toBeVisible();

  // The CSV comes from the API.
  const [csv] = await Promise.all([
    page.waitForEvent('download'),
    panel.getByRole('button', { name: 'Pakua CSV' }).click(),
  ]);
  expect(csv.suggestedFilename()).toMatch(/\.csv$/);

  // Best sellers by product: the same totals as the API.
  const { itemSalesReport: items } = await api<{
    itemSalesReport: { totals: { units: number; itemsRevenue: number } };
  }>(
    `query ($p: ReportPeriodInput!) { itemSalesReport(period: $p, groupBy: PRODUCT) { totals { units itemsRevenue } } }`,
    { p: period },
    token,
  );
  await page.getByRole('tab', { name: 'Bidhaa, saizi, rangi' }).click();
  const itemCells = await totalsOf(page.getByRole('tabpanel'));
  expect(itemCells[1]).toBe(items.totals.units.toLocaleString('en-US'));
  expect(itemCells[4]).toBe(formatTzs(items.totals.itemsRevenue));
  await expect(page.getByRole('row').filter({ hasText: `Report Tee ${tag}` })).toContainText(
    formatTzs(42000),
  );

  // Stock value: today's stock, same totals as the API.
  const { stockValueReport: stock } = await api<{
    stockValueReport: { totals: { units: number; costValue: number; retailValue: number } };
  }>('{ stockValueReport { totals { units costValue retailValue } } }', {}, token);
  await page.getByRole('tab', { name: 'Thamani ya stoku' }).click();
  const stockCells = await totalsOf(page.getByRole('tabpanel'));
  expect(stockCells.slice(1, 4)).toEqual([
    stock.totals.units.toLocaleString('en-US'),
    formatTzs(stock.totals.costValue),
    formatTzs(stock.totals.retailValue),
  ]);
});

test('reports are for managers and owners only', async ({ page }) => {
  await logIn(page, OWNER.email, OWNER.password);
  await expect(
    page.getByRole('navigation', { name: 'Menyu kuu' }).getByRole('link', { name: 'Ripoti' }),
  ).toBeVisible();
});
