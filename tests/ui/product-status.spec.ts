import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

/**
 * The table shows a stock badge that depends on how many items are left.
 * The boundaries were observed on the live app: 0 is out of stock, 1 to 9 is
 * running low, and 10 or more is available.
 */
const BOUNDARIES = [
  { stock: 0, badge: 'Habis' },
  { stock: 1, badge: 'Hampir Habis' },
  { stock: 9, badge: 'Hampir Habis' },
  { stock: 10, badge: 'Tersedia' },
];

test.describe('Stock status badge', () => {
  test('badge changes at the 0, 1 and 10 boundaries', async ({ page, runTag, seedProduct }) => {
    for (const boundary of BOUNDARIES) {
      await seedProduct({ name: `${runTag}-stock-${boundary.stock}`, stock: boundary.stock });
    }

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(runTag);

    for (const boundary of BOUNDARIES) {
      const row = products.rowByName(`${runTag}-stock-${boundary.stock}`);
      await expect(row).toBeVisible();
      await expect(row.locator('td:nth-child(6)')).toHaveText(boundary.badge);
    }
  });
});
