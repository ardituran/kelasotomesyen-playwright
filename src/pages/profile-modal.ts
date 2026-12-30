import { expect, Locator, Page } from '@playwright/test';

/** Page object for the profile modal that previews a profile photo. */
export class ProfileModal {
  readonly dialog: Locator;
  readonly photoInput: Locator;
  readonly preview: Locator;
  readonly saveButton: Locator;
  readonly removePhotoButton: Locator;
  readonly closeButton: Locator;

  constructor(private readonly page: Page) {
    this.dialog = page.locator('.profile-modal');
    this.photoInput = page.locator('#profile_photo');
    this.preview = this.dialog.locator('.profile-preview');
    this.saveButton = this.dialog.getByRole('button', { name: 'Simpan profil' });
    this.removePhotoButton = this.dialog.getByRole('button', { name: 'Hapus foto' });
    this.closeButton = this.dialog.getByRole('button', { name: 'Tutup profil' });
  }

  // Opens the modal from the profile button in the top bar.
  async open(): Promise<void> {
    await this.page.getByRole('button', { name: 'Buka profil dan unggah foto' }).click();
    await expect(this.dialog).toBeVisible();
  }

  /** Uploads a file to the photo input. The avatar in the modal is previewed locally. */
  async uploadPhoto(file: { name: string; mimeType: string; buffer: Buffer }): Promise<void> {
    await this.photoInput.setInputFiles(file);
  }
}
