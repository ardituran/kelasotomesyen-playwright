import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

test.describe('Search and category filter', () => {
  test('search narrows the table to the matching product', async ({ page, runTag, seedProduct }) => {
    const match = await seedProduct({ name: `${runTag}-kopi-enak` });
    const other = await seedProduct({ name: `${runTag}-teh-manis` });

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(`${runTag}-kopi`);

    await expect(products.rowByName(match.name)).toBeVisible();
    await expect(products.rowByName(other.name)).toHaveCount(0);
  });

  test('shows the empty state when nothing matches', async ({ page, runTag }) => {
    const products = new ProductsPage(page);
    await products.goto();

    await products.search(`${runTag}-tidak-ada-produk`);

    await expect(products.emptyState).toBeVisible();
    await expect(products.rows).toHaveCount(0);
  });

  test('category filter only shows products from that category', async ({
    page,
    runTag,
    seedProduct,
  }) => {
    const books = await seedProduct({ name: `${runTag}-buku`, category: 'Books' });
    const toys = await seedProduct({ name: `${runTag}-mainan`, category: 'Toys' });

    const products = new ProductsPage(page);
    await products.goto();
    await products.filterByCategory('Toys');

    await expect
      .poll(async () => {
        const cells = await page.locator('table tbody tr td:nth-child(2)').allInnerTexts();
        return cells.map((cell) => cell.trim());
      })
      .not.toContain('Books');

    const categories = (await page.locator('table tbody tr td:nth-child(2)').allInnerTexts()).map(
      (cell) => cell.trim(),
    );
    expect(categories.length).toBeGreaterThan(0);
    expect(categories.every((category) => category === 'Toys')).toBe(true);

    await products.search(runTag);
    await expect(products.rowByName(toys.name)).toBeVisible();
    await expect(products.rowByName(books.name)).toHaveCount(0);
  });
});
