import { Dialog, expect, Locator, Page } from '@playwright/test';
import { Category } from '../data/products';

function exactText(value: string): RegExp {
  return new RegExp(`^${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
}

/** Page object for the /products list page. */
export class ProductsPage {
  readonly title: Locator;
  readonly table: Locator;
  readonly rows: Locator;
  readonly searchInput: Locator;
  readonly categoryFilter: Locator;
  readonly addButton: Locator;
  readonly refreshButton: Locator;
  readonly logoutButton: Locator;
  readonly previousPageButton: Locator;
  readonly nextPageButton: Locator;
  readonly emptyState: Locator;
  readonly summaryStrip: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('products-title');
    this.table = page.locator('table');
    this.rows = page.locator('table tbody tr');
    this.searchInput = page.getByTestId('search-input');
    this.categoryFilter = page.getByTestId('category-filter');
    this.addButton = page.getByTestId('add-product-button-header');
    this.refreshButton = page.getByTestId('refresh-button');
    this.logoutButton = page.getByTestId('logout-button');
    this.previousPageButton = page.getByTestId('previous-page-button');
    this.nextPageButton = page.getByTestId('next-page-button');
    this.emptyState = page.getByText('Belum ada produk yang cocok.');
    this.summaryStrip = page.locator('.summary-strip');
  }

  async goto(): Promise<void> {
    await this.page.goto('/products', { waitUntil: 'domcontentloaded' });
    await this.expectLoaded();
  }

  // Waits until the search box and the add button are visible.
  async expectLoaded(): Promise<void> {
    await expect(this.searchInput).toBeVisible();
    await expect(this.addButton).toBeVisible();
  }

  /** Rows whose product name matches exactly, so -stock-1 never matches -stock-10. */
  rowByName(name: string): Locator {
    return this.rows.filter({
      has: this.page.locator('[data-testid^="product-name-"]', { hasText: exactText(name) }),
    });
  }

  // Types a search term into the search box.
  async search(term: string): Promise<void> {
    await this.searchInput.fill(term);
  }

  // Picks a category from the filter dropdown.
  async filterByCategory(category: Category | 'Semua kategori'): Promise<void> {
    await this.categoryFilter.selectOption({ label: category });
  }

  // Clicks the add product button above the table.
  async openCreateForm(): Promise<void> {
    await this.addButton.click();
  }

  // Clicks the edit button in the row with this exact product name.
  async openEditForm(name: string): Promise<void> {
    await this.rowByName(name).locator('button[data-testid^="edit-button-"]').click();
  }

  /**
   * Deletes a row through the UI. The site asks for confirmation with a native
   * window.confirm dialog, so the dialog is expected here.
   * Returns the confirmation text for tests that want to assert it.
   */
  async deleteProduct(name: string, options: { accept?: boolean } = {}): Promise<string> {
    const row = this.rowByName(name);
    let message = '';
    // The dialog listener must be attached before the click: an unhandled
    // native dialog blocks the click action until it is answered.
    const onDialog = (dialog: Dialog) => {
      message = dialog.message();
      if (options.accept ?? true) {
        void dialog.accept();
      } else {
        void dialog.dismiss();
      }
    };
    this.page.once('dialog', onDialog);
    try {
      await row.locator('button[data-testid^="delete-button-"]').click();
    } finally {
      this.page.off('dialog', onDialog);
    }
    return message;
  }

  // Returns the page number button for the given number.
  pageButton(pageNumber: number): Locator {
    return this.page.getByTestId(`page-button-${pageNumber}`);
  }

  // Moves the table to the next page.
  async nextPage(): Promise<void> {
    await this.nextPageButton.click();
  }

  // Moves the table back to the previous page.
  async previousPage(): Promise<void> {
    await this.previousPageButton.click();
  }

  // Logs out and waits until the browser lands on the login page.
  async logout(): Promise<void> {
    await this.logoutButton.click();
    await expect(this.page).toHaveURL(/\/login$/);
  }

  // Clicks the refresh button above the table.
  async reloadProducts(): Promise<void> {
    await this.refreshButton.click();
  }

  /** Reads the three counters in the summary strip above the product table. */
  async summaryCounts(): Promise<{ total: number; available: number; needsCheck: number }> {
    const read = async (label: string): Promise<number> => {
      const value = await this.summaryStrip
        .locator('div', { hasText: label })
        .locator('strong')
        .innerText();
      return Number(value.trim());
    };
    return {
      total: await read('Total produk'),
      available: await read('Stok tersedia'),
      needsCheck: await read('Perlu dicek'),
    };
  }
}
