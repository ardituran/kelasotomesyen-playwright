import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

test.describe('Summary strip and refresh', () => {
  test('the refresh button reloads the list and shows a new product', async ({
    page,
    runTag,
    seedProduct,
  }) => {
    const products = new ProductsPage(page);
    await products.goto();
    await products.search(runTag);
    await expect(products.emptyState).toBeVisible();

    const product = await seedProduct({ name: `${runTag}-refresh` });

    // The page still holds the list from before the seed until refresh is clicked.
    await products.reloadProducts();
    await expect(products.rowByName(product.name)).toBeVisible();
  });

  test('the summary strip counts products and updates on refresh', async ({
    page,
    runTag,
    seedProduct,
  }) => {
    const products = new ProductsPage(page);
    await products.goto();
    const before = await products.summaryCounts();

    await seedProduct({ name: `${runTag}-sum-0`, stock: 0 });
    await seedProduct({ name: `${runTag}-sum-5`, stock: 5 });
    await seedProduct({ name: `${runTag}-sum-15`, stock: 15 });

    await products.reloadProducts();
    await expect
      .poll(async () => (await products.summaryCounts()).total)
      .toBeGreaterThanOrEqual(before.total + 3);

    const after = await products.summaryCounts();
    // Stock above 0 counts as available; stock below 10 needs a check.
    // Lower bounds keep this test stable if another worker seeds at the same time.
    expect(after.available).toBeGreaterThanOrEqual(before.available + 2);
    expect(after.needsCheck).toBeGreaterThanOrEqual(before.needsCheck + 2);
  });
});
