import { expect, Locator, Page } from '@playwright/test';
import { Category } from '../data/products';
import { DatePicker } from './date-picker';

export interface ProductFormValues {
  name?: string;
  price?: string;
  stock?: string;
  category?: Category;
  description?: string;
}

/** The modal used for both "Tambah Produk" and "Edit Produk". */
export class ProductFormModal {
  readonly root: Locator;
  readonly nameInput: Locator;
  readonly priceInput: Locator;
  readonly stockInput: Locator;
  readonly categorySelect: Locator;
  readonly descriptionInput: Locator;
  readonly submitButton: Locator;
  readonly cancelButton: Locator;
  readonly errorMessage: Locator;
  readonly datePicker: DatePicker;

  constructor(private readonly page: Page) {
    this.root = page.getByTestId('product-modal');
    this.nameInput = this.root.getByTestId('product-name-input');
    this.priceInput = this.root.getByTestId('product-price-input');
    this.stockInput = this.root.getByTestId('product-stock-input');
    this.categorySelect = this.root.getByTestId('product-category-input');
    this.descriptionInput = this.root.getByTestId('product-description-input');
    this.submitButton = this.root.getByTestId('submit-button');
    this.cancelButton = this.root.getByTestId('cancel-button');
    this.errorMessage = this.root.getByTestId('form-error');
    this.datePicker = new DatePicker(page);
  }

  // Waits until the modal and the name field are visible.
  async expectOpen(): Promise<void> {
    await expect(this.root).toBeVisible();
    await expect(this.nameInput).toBeVisible();
  }

  // Fills only the fields the caller passed in.
  async fill(values: ProductFormValues): Promise<void> {
    if (values.name !== undefined) await this.nameInput.fill(values.name);
    if (values.price !== undefined) await this.priceInput.fill(values.price);
    if (values.stock !== undefined) await this.stockInput.fill(values.stock);
    if (values.category !== undefined) await this.categorySelect.selectOption(values.category);
    if (values.description !== undefined) await this.descriptionInput.fill(values.description);
  }

  // Saves the form.
  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  // Closes the form without saving.
  async cancel(): Promise<void> {
    await this.cancelButton.click();
    await expect(this.root).toBeHidden();
  }

  // Waits until the modal is hidden.
  async expectClosed(): Promise<void> {
    await expect(this.root).toBeHidden();
  }
}
