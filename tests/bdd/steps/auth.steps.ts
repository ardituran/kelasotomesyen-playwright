import { expect } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { ENV } from '../../../src/config/env';
import { LoginPage } from '../../../src/pages/login-page';
import { ProductsPage } from '../../../src/pages/products-page';
import { test } from '../../fixtures';

const { Given, When, Then } = createBdd(test);

Given('the login page is open', async ({ page }) => {
  await new LoginPage(page).goto();
});

When('the user signs in with a valid account', async ({ page }) => {
  await new LoginPage(page).login(ENV.email, ENV.password);
});

When('the user signs in with a wrong password', async ({ page }) => {
  await new LoginPage(page).login(ENV.email, 'wrong-password-123');
});

When('the user signs out', async ({ page }) => {
  await new ProductsPage(page).logout();
});

Then('the product list is visible', async ({ page }) => {
  await new ProductsPage(page).expectLoaded();
});

Then('the login page is visible', async ({ page }) => {
  await new LoginPage(page).expectVisible();
});

Then('the login page shows the error {string}', async ({ page }, message: string) => {
  await expect(new LoginPage(page).errorMessage).toHaveText(message);
});
