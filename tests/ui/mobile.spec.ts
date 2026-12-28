import { devices } from '@playwright/test';
import { ProductFormModal } from '../../src/pages/product-form-modal';
import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

// Pixel 7 viewport (412 x 839). The page should stay usable on a phone width.
test.use({ ...devices['Pixel 7'] });

test.describe('Mobile viewport', () => {
  test('the product list fits the screen without page-level horizontal scroll', async ({
    page,
    runTag,
    seedProduct,
  }) => {
    await seedProduct({ name: `${runTag}-mobile` });

    const products = new ProductsPage(page);
    await products.goto();

    await expect(products.title).toBeVisible();
    await expect(products.searchInput).toBeVisible();
    await expect(products.addButton).toBeVisible();
    await expect(products.rowByName(`${runTag}-mobile`)).toBeAttached();

    const overflow = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client);
  });

  test('the add product modal fits inside the viewport', async ({ page }) => {
    const products = new ProductsPage(page);
    await products.goto();
    await products.openCreateForm();

    const form = new ProductFormModal(page);
    await expect(form.root).toBeVisible();
    const box = await form.root.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewport!.height);

    await form.cancel();
  });
});
