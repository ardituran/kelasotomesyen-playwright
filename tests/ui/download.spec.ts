import fs from 'node:fs';
import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

test.describe('Android APK download', () => {
  test('the download button serves a non-empty APK file', async ({ page }) => {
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
});
