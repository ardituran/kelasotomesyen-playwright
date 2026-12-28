import fs from 'node:fs';
import { ENV, assertCredentials } from '../../src/config/env';
import { LoginPage } from '../../src/pages/login-page';
import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

// The logout test in auth.spec ends the session for the whole shared account.
// By the time this file runs, the stored storageState token has no live
// session on the server, so /api/download/android answers 403. Sign in fresh
// here so the download request carries a session that still exists.
test.use({ storageState: { cookies: [], origins: [] } });

async function signInAndOpenProducts(page: import('@playwright/test').Page) {
  assertCredentials();
  const login = new LoginPage(page);
  await login.goto();
  await login.login(ENV.email, ENV.password);

  const products = new ProductsPage(page);
  await products.expectLoaded();
  return products;
}

test.describe('Android APK download', () => {
  test('the download button serves a non-empty APK file', async ({ page }) => {
    const products = await signInAndOpenProducts(page);
    await products.expectLoaded();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Unduh APK Android' }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('kelas-otomesyen-testapp.apk');

    const path = await download.path();
    const bytes = fs.readFileSync(path);
    expect(bytes.length).toBeGreaterThan(0);
    // An APK is a zip archive, so the first two bytes are "PK".
    expect(bytes.subarray(0, 2).toString()).toBe('PK');
  });

  test('shows an alert when the download request fails', async ({ page }) => {
    await page.route('**/api/download/android', (route) =>
      route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Batas unduhan tercapai.', status: 403 }),
      }),
    );

    const products = await signInAndOpenProducts(page);
    await page.getByRole('button', { name: 'Unduh APK Android' }).click();

    await expect(page.getByRole('alert')).toHaveText('Gagal mengunduh APK. Coba lagi.');
  });
});
