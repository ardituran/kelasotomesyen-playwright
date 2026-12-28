import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

test.describe('Pagination', () => {
  test('page holds ten rows and next/previous move between pages', async ({
    page,
    runTag,
    seedProduct,
  }) => {
    // Enough rows for a second page to exist even on a fresh site.
    for (let index = 1; index <= 12; index += 1) {
      await seedProduct({ name: `${runTag}-page-${String(index).padStart(2, '0')}` });
    }

    const products = new ProductsPage(page);
    await products.goto();

    await expect(products.rows).toHaveCount(10);
    await expect(products.pageButton(2)).toBeVisible();

    const firstNameOnPageOne = await page
      .locator('table tbody tr [data-testid^="product-name-"]')
      .first()
      .innerText();

    await products.nextPage();
    await expect
      .poll(async () =>
        page.locator('table tbody tr [data-testid^="product-name-"]').first().innerText(),
      )
      .not.toBe(firstNameOnPageOne);
    expect(await products.rows.count()).toBeGreaterThan(0);
    expect(await products.rows.count()).toBeLessThanOrEqual(10);

    await products.previousPage();
    await expect
      .poll(async () =>
        page.locator('table tbody tr [data-testid^="product-name-"]').first().innerText(),
      )
      .toBe(firstNameOnPageOne);
  });

  test('number buttons jump straight to a page', async ({ page, runTag, seedProduct }) => {
    for (let index = 1; index <= 12; index += 1) {
      await seedProduct({ name: `${runTag}-jump-${String(index).padStart(2, '0')}` });
    }

    const products = new ProductsPage(page);
    await products.goto();
    const firstNameOnPageOne = await page
      .locator('table tbody tr [data-testid^="product-name-"]')
      .first()
      .innerText();

    await products.pageButton(2).click();
    await expect(products.pageButton(2)).toHaveClass(/active/);
    await expect
      .poll(async () =>
        page.locator('table tbody tr [data-testid^="product-name-"]').first().innerText(),
      )
      .not.toBe(firstNameOnPageOne);

    await products.pageButton(1).click();
    await expect(products.pageButton(1)).toHaveClass(/active/);
    await expect
      .poll(async () =>
        page.locator('table tbody tr [data-testid^="product-name-"]').first().innerText(),
      )
      .toBe(firstNameOnPageOne);
  });
});
