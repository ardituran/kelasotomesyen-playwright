import { ENV } from '../../src/config/env';
import { expect, test } from '../fixtures';

/**
 * Visual snapshots cover the two screens that do not depend on product data:
 * the login page and the empty product form. Snapshot baselines live in
 * tests/ui/visual.spec.ts-snapshots and are compared pixel by pixel.
 */
test.describe('Visual snapshots', () => {
  test('login page matches the baseline', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'id-ID', baseURL: ENV.baseURL });
    const page = await context.newPage();
    await page.goto('/login');
    await expect(page.getByTestId('login-email-input')).toBeVisible();

    await expect(page).toHaveScreenshot('login.png', {
      fullPage: true,
      animations: 'disabled',
      maxDiffPixelRatio: 0.01,
    });
    await context.close();
  });

  test('empty product form matches the baseline', async ({ page }) => {
    await page.goto('/products');
    await page.getByTestId('add-product-button-header').click();
    const form = page.getByTestId('product-form');
    await expect(form).toBeVisible();

    await expect(form).toHaveScreenshot('product-form.png', {
      animations: 'disabled',
      maxDiffPixelRatio: 0.01,
    });
  });
});
