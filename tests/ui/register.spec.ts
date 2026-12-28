import { RegisterPage } from '../../src/pages/register-page';
import { expect, test } from '../fixtures';

// The register page is only reachable without a session.
test.use({ storageState: { cookies: [], origins: [] } });

/**
 * These tests cover the rules the register form checks before it creates an
 * account. A successful registration is left out on purpose: the shared site
 * has no way to delete an account, so a passing test would leave one behind.
 */
test.describe('Register (UI)', () => {
  test.beforeEach(async ({ page }) => {
    await new RegisterPage(page).goto();
  });

  test('mismatched passwords are rejected', async ({ page }) => {
    const register = new RegisterPage(page);
    await register.fill({
      fullName: 'Uji Coba',
      email: `uji-${Date.now()}@gmail.com`,
      password: 'Rahasia123!',
      confirmPassword: 'Rahasia124!',
      agreeTerms: true,
    });
    await register.submit();

    await expect(register.errorMessage).toHaveText('Kata sandi tidak cocok');
    await expect(page).toHaveURL(/\/register$/);
  });

  test('disposable email addresses are rejected', async ({ page }) => {
    const register = new RegisterPage(page);
    await register.fill({
      fullName: 'Uji Coba',
      email: `uji-${Date.now()}@yopmail.com`,
      password: 'Rahasia123!',
      confirmPassword: 'Rahasia123!',
      agreeTerms: true,
    });
    await register.submit();

    await expect(register.errorMessage).toContainText('Email sementara tidak dapat digunakan');
    await expect(page).toHaveURL(/\/register$/);
  });

  test('the terms checkbox must be ticked', async ({ page }) => {
    const register = new RegisterPage(page);
    await register.fill({
      fullName: 'Uji Coba',
      email: `uji-${Date.now()}@gmail.com`,
      password: 'Rahasia123!',
      confirmPassword: 'Rahasia123!',
      agreeTerms: false,
    });
    await register.submit();

    await expect(register.errorMessage).toHaveText('Anda harus menyetujui Syarat & Ketentuan');
    await expect(page).toHaveURL(/\/register$/);
  });
});
