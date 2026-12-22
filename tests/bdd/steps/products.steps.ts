import { createBdd } from 'playwright-bdd';
import { addDays, todayInJakarta } from '../../../src/data/products';
import { ProductFormModal } from '../../../src/pages/product-form-modal';
import { ProductsPage } from '../../../src/pages/products-page';
import { expect } from '@playwright/test';
import { test } from '../../fixtures';

const { Given, When, Then } = createBdd(test);

/** Scenario data uses short names. The run tag keeps every run unique on the shared site. */
function fullName(runTag: string, name: string): string {
  return `${runTag}-${name}`;
}

Given('a product {string} exists', async ({ runTag, seedProduct }, name: string) => {
  await seedProduct({ name: fullName(runTag, name), stock: 4 });
});

Given('the product list is open', async ({ page }) => {
  await new ProductsPage(page).goto();
});

When(
  'the user creates a product {string} with stock {int} and a date {int} days from today',
  async ({ page, runTag, productsApi }, name: string, stock: number, days: number) => {
    const products = new ProductsPage(page);
    await products.openCreateForm();

    const form = new ProductFormModal(page);
    await form.expectOpen();
    await form.fill({
      name: fullName(runTag, name),
      price: '15000',
      stock: String(stock),
      category: 'Books',
      description: 'Created from the Playwright BDD scenario',
    });
    await form.datePicker.selectDate(addDays(todayInJakarta(), days));
    await form.submit();
    await form.expectClosed();

    await products.search(fullName(runTag, name));

    // Taking productsApi registers the prefix cleanup in teardown.
    const saved = await productsApi.listProducts();
    expect(saved.some((product) => product.name === fullName(runTag, name))).toBe(true);
  },
);

When('the user searches for {string}', async ({ page }, term: string) => {
  await new ProductsPage(page).search(term);
});

When(
  'the user deletes the product {string} and accepts the confirm dialog',
  async ({ page, runTag }, name: string) => {
    await new ProductsPage(page).deleteProduct(fullName(runTag, name));
  },
);

Then(
  'the product row {string} shows the status {string}',
  async ({ page, runTag }, name: string, status: string) => {
    const row = new ProductsPage(page).rowByName(fullName(runTag, name));
    await expect(row).toBeVisible();
    await expect(row.locator('td:nth-child(6)')).toHaveText(status);
  },
);

Then('the product row {string} is gone', async ({ page, runTag }, name: string) => {
  await expect(new ProductsPage(page).rowByName(fullName(runTag, name))).toHaveCount(0);
});

Then('the product list shows the empty state {string}', async ({ page }, message: string) => {
  await expect(page.getByText(message)).toBeVisible();
});
