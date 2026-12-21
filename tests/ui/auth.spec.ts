import { ENV, assertCredentials } from '../../src/config/env';
import { LoginPage } from '../../src/pages/login-page';
import { ProductsPage } from '../../src/pages/products-page';
import { expect, test } from '../fixtures';

// These tests exercise the login form itself, so they start without a session.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Authentication (UI)', () => {
  test('protected page without a session redirects to login', async ({ page }) => {
    await page.goto('/products');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('login-email-input')).toBeVisible();
  });

  test('valid credentials open the product lab', { tag: '@smoke' }, async ({ page }) => {
    assertCredentials();
    const login = new LoginPage(page);
    await login.goto();

    await login.login(ENV.email, ENV.password);

    await expect(page).toHaveURL(/\/products/);
    await expect(page.getByTestId('products-title')).toBeVisible();
  });

  test('wrong password shows an error and keeps the user on the login page', async ({ page }) => {
    assertCredentials();
    const login = new LoginPage(page);
    await login.goto();

    await login.login(ENV.email, 'wrong-password-12345');

    await expect(login.errorMessage).toHaveText('Invalid login credentials');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('empty submit is stopped by native validation', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();

    await login.submitButton.click();

    await expect(page).toHaveURL(/\/login$/);
    expect(
      await login.emailInput.evaluate((el: HTMLInputElement) => el.validity.valueMissing),
    ).toBe(true);
    expect(
      await login.passwordInput.evaluate((el: HTMLInputElement) => el.validity.valueMissing),
    ).toBe(true);
    await expect(login.errorMessage).toBeHidden();
  });

  test('logout ends the session and the product lab redirects back to login', async ({ page }) => {
    assertCredentials();
    const login = new LoginPage(page);
    await login.goto();
    await login.login(ENV.email, ENV.password);
    const products = new ProductsPage(page);
    await products.expectLoaded();

    await products.logout();

    await page.goto('/products');
    await expect(page).toHaveURL(/\/login$/);
  });
});
