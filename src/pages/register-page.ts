import { expect, Locator, Page } from '@playwright/test';

/** Page object for the /register page. */
export class RegisterPage {
  readonly fullNameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly termsCheckbox: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.fullNameInput = page.getByTestId('register-fullname-input');
    this.emailInput = page.getByTestId('register-email-input');
    this.passwordInput = page.getByTestId('register-password-input');
    this.confirmPasswordInput = page.getByTestId('register-confirm-password-input');
    this.termsCheckbox = page.getByTestId('register-terms-checkbox');
    this.submitButton = page.getByTestId('register-submit-button');
    this.errorMessage = page.getByTestId('register-error');
  }

  // Opens the register page and waits for the name field.
  async goto(): Promise<void> {
    await this.page.goto('/register', { waitUntil: 'domcontentloaded' });
    await expect(this.fullNameInput).toBeVisible();
  }

  // Fills every field and sets the terms checkbox.
  async fill(form: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
    agreeTerms: boolean;
  }): Promise<void> {
    await this.fullNameInput.fill(form.fullName);
    await this.emailInput.fill(form.email);
    await this.passwordInput.fill(form.password);
    await this.confirmPasswordInput.fill(form.confirmPassword);
    await this.termsCheckbox.setChecked(form.agreeTerms);
  }

  // Sends the register form.
  async submit(): Promise<void> {
    await this.submitButton.click();
  }
}
