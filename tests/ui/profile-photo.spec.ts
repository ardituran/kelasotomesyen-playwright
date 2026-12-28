import { ProductsPage } from '../../src/pages/products-page';
import { ProfileModal } from '../../src/pages/profile-modal';
import { expect, test } from '../fixtures';

// A 1x1 transparent PNG, enough to prove the preview accepts a real image.
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

test.describe('Profile photo upload', () => {
  test.beforeEach(async ({ page }) => {
    await new ProductsPage(page).goto();
  });

  test('the profile modal opens and closes', async ({ page }) => {
    const modal = new ProfileModal(page);
    await modal.open();

    await expect(modal.dialog.getByRole('heading', { name: 'Profil latihan' })).toBeVisible();
    await expect(modal.dialog.getByText('Pilih gambar profil')).toBeVisible();

    await modal.closeButton.click();
    await expect(modal.dialog).toBeHidden();
  });

  test('a non-image file is rejected', async ({ page }) => {
    const modal = new ProfileModal(page);
    await modal.open();
    await modal.uploadPhoto({
      name: 'notes.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('bukan gambar'),
    });

    await expect(modal.dialog.getByText('Pilih gambar JPG, PNG, atau WebP')).toBeVisible();
    await expect(modal.removePhotoButton).toHaveCount(0);
  });

  test('a PNG shows a preview, can be removed, and saves to the header avatar', async ({
    page,
  }) => {
    const modal = new ProfileModal(page);
    await modal.open();
    await modal.uploadPhoto({ name: 'avatar.png', mimeType: 'image/png', buffer: PNG_1X1 });

    await expect(modal.preview.locator('img')).toHaveAttribute('alt', 'Preview foto profil');
    await expect(modal.removePhotoButton).toBeVisible();

    // Removing the preview goes back to the initial letter and the upload prompt.
    await modal.removePhotoButton.click();
    await expect(modal.removePhotoButton).toHaveCount(0);
    await expect(modal.dialog.getByText('Pilih gambar profil')).toBeVisible();

    await modal.uploadPhoto({ name: 'avatar.png', mimeType: 'image/png', buffer: PNG_1X1 });
    await modal.saveButton.click();

    await expect(modal.dialog).toBeHidden();
    await expect(page.locator('.user-avatar img')).toHaveAttribute('alt', 'Foto profil');
  });
});
