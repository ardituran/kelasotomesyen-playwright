import { ProductFormModal } from '../../src/pages/product-form-modal';
import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

test.describe('Create product validation', () => {
  test.beforeEach(async ({ page }) => {
    const products = new ProductsPage(page);
    await products.goto();
    await products.openCreateForm();
    await new ProductFormModal(page).expectOpen();
  });

  test('missing date is rejected with an inline error and nothing is saved', async ({
    page,
    runTag,
  }) => {
    const form = new ProductFormModal(page);
    const name = `${runTag}-without-date`;

    await form.fill({
      name,
      price: '15000',
      stock: '4',
      category: 'Books',
      description: 'Produk tanpa tanggal',
    });
    await form.submit();

    await expect(form.errorMessage).toHaveText('Harga, stok, dan tanggal tersedia wajib diisi');
    await expect(form.root).toBeVisible();

    await form.cancel();
    await expect(form.root).toBeHidden();

    const products = new ProductsPage(page);
    await products.search(name);
    await expect(products.emptyState).toBeVisible();
  });

  test('required fields block an empty submit', async ({ page }) => {
    const form = new ProductFormModal(page);

    await form.submit();

    await expect(form.root).toBeVisible();
    expect(
      await form.nameInput.evaluate((el: HTMLInputElement) => el.validity.valueMissing),
    ).toBe(true);
    expect(
      await form.priceInput.evaluate((el: HTMLInputElement) => el.validity.valueMissing),
    ).toBe(true);
    expect(
      await form.stockInput.evaluate((el: HTMLInputElement) => el.validity.valueMissing),
    ).toBe(true);
    expect(
      await form.descriptionInput.evaluate((el: HTMLTextAreaElement) => el.validity.valueMissing),
    ).toBe(true);
  });

  test('price must be a multiple of 1000 and cannot be negative', async ({ page }) => {
    const form = new ProductFormModal(page);

    await form.priceInput.fill('1500');
    expect(
      await form.priceInput.evaluate((el: HTMLInputElement) => el.validity.stepMismatch),
    ).toBe(true);

    await form.priceInput.fill('15000');
    expect(
      await form.priceInput.evaluate((el: HTMLInputElement) => el.validity.stepMismatch),
    ).toBe(false);

    await form.priceInput.fill('-1000');
    expect(
      await form.priceInput.evaluate((el: HTMLInputElement) => el.validity.rangeUnderflow),
    ).toBe(true);
  });
});
