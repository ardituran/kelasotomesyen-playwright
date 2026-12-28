import fs from 'node:fs';
import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

test.describe('Android APK download', () => {
  test('the download button serves a non-empty APK file', async ({ page }) => {
    // The real endpoint answers 403 from some networks, for example GitHub runners.
    // Stub the file so this test checks the page behaviour, not the network.
    const apkBytes = Buffer.concat([Buffer.from('PK\u0003\u0004'), Buffer.from('fake-apk-body')]);
    await page.route('**/api/download/android', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/vnd.android.package-archive',
        body: apkBytes,
      }),
    );

    await new ProductsPage(page).goto();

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

    await new ProductsPage(page).goto();
    await page.getByRole('button', { name: 'Unduh APK Android' }).click();

    await expect(page.getByRole('alert')).toHaveText('Gagal mengunduh APK. Coba lagi.');
  });
});
