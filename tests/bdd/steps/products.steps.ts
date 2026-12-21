import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { addDays, Category, todayInJakarta } from '../../../src/data/products';
import { DatePicker, monthLabel } from '../../../src/pages/date-picker';
import { ProductFormModal } from '../../../src/pages/product-form-modal';
import { ProductsPage } from '../../../src/pages/products-page';
import { test } from '../../fixtures';

const { Given, When, Then } = createBdd(test);

/** Scenario data uses short names. The run tag keeps every run unique on the shared site. */
function fullName(runTag: string, name: string): string {
  return `${runTag}-${name}`;
}

function nextMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
}

Given('a product {string} exists', async ({ runTag, seedProduct }, name: string) => {
  await seedProduct({ name: fullName(runTag, name), stock: 4 });
});

Given(
  'a product {string} exists with stock {int}',
  async ({ runTag, seedProduct }, name: string, stock: number) => {
    await seedProduct({ name: fullName(runTag, name), stock });
  },
);

Given(
  'a product {string} exists in category {string}',
  async ({ runTag, seedProduct }, name: string, category: string) => {
    await seedProduct({ name: fullName(runTag, name), category: category as Category });
  },
);

Given('the product list is open', async ({ page }) => {
  await new ProductsPage(page).goto();
});

Given('the product form is open', async ({ page }) => {
  const products = new ProductsPage(page);
  await products.goto();
  await products.openCreateForm();
  await new ProductFormModal(page).expectOpen();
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

When(
  'the user edits the product {string} to name {string} and price {int}',
  async ({ page, runTag }, name: string, newName: string, price: number) => {
    const products = new ProductsPage(page);
    await products.search(fullName(runTag, name));
    await products.openEditForm(fullName(runTag, name));

    const form = new ProductFormModal(page);
    await form.expectOpen();
    await form.fill({ name: fullName(runTag, newName), price: String(price) });
    await form.submit();
    await form.expectClosed();

    await products.search(fullName(runTag, newName));
  },
);

When('the user searches for {string}', async ({ page }, term: string) => {
  await new ProductsPage(page).search(term);
});

When('the user searches for the product {string}', async ({ page, runTag }, name: string) => {
  await new ProductsPage(page).search(fullName(runTag, name));
});

When('the user searches for the run tag', async ({ page, runTag }) => {
  await new ProductsPage(page).search(runTag);
});

When('the user filters the list by category {string}', async ({ page }, category: string) => {
  await new ProductsPage(page).filterByCategory(category as Category);
});

When(
  'the user deletes the product {string} and accepts the confirm dialog',
  async ({ page, runTag }, name: string) => {
    await new ProductsPage(page).deleteProduct(fullName(runTag, name));
  },
);

When(
  'the user clicks delete on the product {string} and dismisses the confirm dialog',
  async ({ page, runTag }, name: string) => {
    await new ProductsPage(page).deleteProduct(fullName(runTag, name), { accept: false });
  },
);

When(
  'the user submits a product {string} without a date',
  async ({ page, runTag }, name: string) => {
    const form = new ProductFormModal(page);
    await form.fill({
      name: fullName(runTag, name),
      price: '15000',
      stock: '4',
      category: 'Books',
      description: 'Created without a date in the BDD scenario',
    });
    await form.submit();
  },
);

When('the user cancels the product form', async ({ page }) => {
  await new ProductFormModal(page).cancel();
});

When('the user moves the calendar forward one month', async ({ page }) => {
  const picker = new DatePicker(page);
  await picker.open();
  await picker.nextMonthButton.click();
});

When('the user moves the calendar back one month', async ({ page }) => {
  await new DatePicker(page).previousMonthButton.click();
});

Then('the calendar shows the current month', async ({ page }) => {
  await expect(new DatePicker(page).monthHeading).toHaveText(monthLabel(todayInJakarta()));
});

Then('the calendar shows the next month', async ({ page }) => {
  const picker = new DatePicker(page);
  await expect(picker.monthHeading).toHaveText(monthLabel(nextMonth(todayInJakarta())));
});

Then('the form shows the error {string}', async ({ page }, message: string) => {
  await expect(new ProductFormModal(page).errorMessage).toHaveText(message);
});

Then('the product form is still open', async ({ page }) => {
  await new ProductFormModal(page).expectOpen();
});

Then(
  'the product row {string} shows the status {string}',
  async ({ page, runTag }, name: string, status: string) => {
    const row = new ProductsPage(page).rowByName(fullName(runTag, name));
    await expect(row).toBeVisible();
    await expect(row.locator('td:nth-child(6)')).toHaveText(status);
  },
);

Then(
  'the product row {string} shows the price {string}',
  async ({ page, runTag }, name: string, price: string) => {
    const row = new ProductsPage(page).rowByName(fullName(runTag, name));
    await expect(row).toBeVisible();
    await expect(row).toContainText(price);
  },
);

Then('the product row {string} is visible', async ({ page, runTag }, name: string) => {
  await expect(new ProductsPage(page).rowByName(fullName(runTag, name))).toBeVisible();
});

Then('the product row {string} is not visible', async ({ page, runTag }, name: string) => {
  await expect(new ProductsPage(page).rowByName(fullName(runTag, name))).toHaveCount(0);
});

Then('the product row {string} is gone', async ({ page, runTag }, name: string) => {
  await expect(new ProductsPage(page).rowByName(fullName(runTag, name))).toHaveCount(0);
});

Then('the product list shows the empty state {string}', async ({ page }, message: string) => {
  await expect(page.getByText(message)).toBeVisible();
});
