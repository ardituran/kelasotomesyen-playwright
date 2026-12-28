import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

test.describe('API playground page', () => {
  test('the API playground link opens the Swagger page in a new tab', async ({ page, context }) => {
    await new ProductsPage(page).goto();

    const popupPromise = context.waitForEvent('page');
    await page.getByTestId('swagger-link').click();
    const docs = await popupPromise;

    await docs.waitForLoadState('domcontentloaded');
    await expect(docs).toHaveURL(/\/api-docs(\.html)?$/);
    await expect(docs).toHaveTitle('API Playground — Kelas Otomesyen');
    await expect(docs.getByRole('heading', { level: 1 })).toContainText('Kirim request.');

    // Swagger UI lists the operations and offers an Authorize button.
    await expect(docs.getByRole('button', { name: /Authorize/i }).first()).toBeVisible();
    const operations = await docs.locator('.opblock-summary-path').allInnerTexts();
    expect(operations).toEqual(
      expect.arrayContaining(['/api/login', '/api/products', '/api/products/{id}']),
    );
    await expect(
      docs.locator('.opblock-summary', { hasText: '/api/products' }).first(),
    ).toBeVisible();
  });
});

// The page is static documentation, so it must load without a session too.
test.describe('API playground without a session', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('opens directly and shows the practice steps', async ({ page }) => {
    const response = await page.goto('/api-docs.html');

    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle('API Playground — Kelas Otomesyen');
    await expect(page.getByRole('heading', { name: /Login dan ambil token/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Coba CRUD produk/ })).toBeVisible();
  });
});
