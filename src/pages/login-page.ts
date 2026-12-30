import { expect, Locator, Page } from '@playwright/test';

/** Page object for the /login page. */
export class LoginPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByTestId('login-email-input');
    this.passwordInput = page.getByTestId('login-password-input');
    // The login button has no data-testid, so it is matched by its label.
    this.submitButton = page.getByRole('button', { name: 'Masuk' });
    this.errorMessage = page.getByTestId('login-error');
  }

  // Opens the login page and waits for the email field.
  async goto(): Promise<void> {
    await this.page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(this.emailInput).toBeVisible();
  }

  // Fills the email and password, then clicks the submit button.
  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  // Waits until the submit button is visible on screen.
  async expectVisible(): Promise<void> {
    await expect(this.submitButton).toBeVisible();
  }
}
