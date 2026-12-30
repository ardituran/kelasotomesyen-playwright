import { addDays, todayInJakarta, toIsoDate } from '../../src/data/products';
import { ProductFormModal } from '../../src/pages/product-form-modal';
import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

test.describe('Product CRUD (UI)', () => {
  test(
    'creates a product with a typed price and a date from the calendar',
    { tag: '@smoke' },
    async ({ page, runTag, productsApi }) => {
      const products = new ProductsPage(page);
      await products.goto();
      await products.openCreateForm();

      const form = new ProductFormModal(page);
      await form.expectOpen();

      const name = `${runTag}-ui-create`;
      const availableDate = addDays(todayInJakarta(), 10);

      // Create through the form, using a date from the custom calendar.
      await form.fill({
        name,
        price: '15000',
        stock: '4',
        category: 'Books',
        description: 'Created from the Playwright UI test',
      });

      const clickedDay = await form.datePicker.selectDate(availableDate);
      await expect(form.datePicker.trigger).toContainText(clickedDay);
      await expect(form.datePicker.hiddenInput).toHaveValue(toIsoDate(availableDate));

      await form.submit();
      await form.expectClosed();

      // The table must show the new row with the right price and stock badge.
      await products.search(name);
      const row = products.rowByName(name);
      await expect(row).toBeVisible();
      await expect(row).toContainText('Books');
      await expect(row).toContainText('15.000');
      await expect(row.locator('td:nth-child(6)')).toHaveText('Hampir Habis');

      // The API confirms what the table shows. Taking productsApi also registers
      // this test for the prefix cleanup in teardown.
      const saved = await productsApi.listProducts();
      expect(saved.find((product) => product.name === name)?.available_date).toBe(
        toIsoDate(availableDate),
      );
    },
  );

  test('edits an existing product', async ({ page, runTag, seedProduct }) => {
    // Seed a product through the API, then edit it from the UI.
    const product = await seedProduct({
      name: `${runTag}-ui-edit`,
      price: 20_000,
      stock: 4,
      category: 'Books',
    });

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(product.name);
    await products.openEditForm(product.name);

    const form = new ProductFormModal(page);
    await form.expectOpen();
    await expect(form.nameInput).toHaveValue(product.name);

    const editedName = `${runTag}-ui-edit-done`;
    await form.fill({ name: editedName, price: '25000' });
    await form.submit();
    await form.expectClosed();

    await products.search(editedName);
    const row = products.rowByName(editedName);
    await expect(row).toBeVisible();
    await expect(row).toContainText('25.000');
  });

  test('deletes a product after the browser confirm dialog is accepted', async ({
    page,
    runTag,
    seedProduct,
    productsApi,
  }) => {
    const product = await seedProduct({ name: `${runTag}-ui-delete` });

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(product.name);
    await expect(products.rowByName(product.name)).toBeVisible();

    // Accept the native confirm dialog, then check that the row is gone.
    const message = await products.deleteProduct(product.name);

    expect(message).toBe('Hapus produk ini? Tindakan ini tidak dapat dibatalkan.');
    await expect(products.rowByName(product.name)).toHaveCount(0);

    const afterDelete = await productsApi.get(product.id);
    expect(afterDelete.status()).toBe(404);
  });

  test('keeps the product when the confirm dialog is dismissed', async ({
    page,
    runTag,
    seedProduct,
  }) => {
    const product = await seedProduct({ name: `${runTag}-ui-delete-cancel` });

    const products = new ProductsPage(page);
    await products.goto();
    await products.search(product.name);
    await expect(products.rowByName(product.name)).toBeVisible();

    await products.deleteProduct(product.name, { accept: false });

    await expect(products.rowByName(product.name)).toBeVisible();
  });
});
