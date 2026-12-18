import { expect, test as setup } from '@playwright/test';
import { ENV, assertCredentials } from '../src/config/env';
import { LoginPage } from '../src/pages/login-page';

const authFile = 'playwright/.auth/user.json';

/**
 * Logs in once through the UI and stores the browser state.
 * The app keeps its Supabase session in localStorage, so the stored state
 * lets every UI test start already signed in without repeating the login form.
 */
setup('authenticate as the test account', async ({ page }) => {
  assertCredentials();

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(ENV.email, ENV.password);

  await expect(page).toHaveURL(/\/products/);
  await expect(page.getByTestId('search-input')).toBeVisible();

  await page.context().storageState({ path: authFile });
});
