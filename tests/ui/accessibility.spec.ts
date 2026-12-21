import AxeBuilder from '@axe-core/playwright';
import { Page } from '@playwright/test';
import { ENV } from '../../src/config/env';
import { expect, test } from '../fixtures';

type Violation = { id: string; impact: string | null; nodes: number };

/**
 * Findings that already exist on the shared test site and cannot be fixed from
 * this repo (checked 2026-12-19). A new rule id at serious or critical impact
 * still fails the test. The number of affected nodes is printed in the failure
 * message but not asserted, because the product list content changes per run.
 */
const KNOWN: Record<'login' | 'product-list' | 'product-form', string[]> = {
  login: ['color-contrast'],
  'product-list': ['color-contrast', 'label-content-name-mismatch'],
  'product-form': ['color-contrast', 'label-content-name-mismatch'],
};

async function unexpectedViolations(
  page: Page,
  known: string[],
  selector?: string,
): Promise<{ unexpected: Violation[]; known: Violation[] }> {
  const builder = new AxeBuilder({ page });
  if (selector) builder.include(selector);
  const results = await builder.analyze();
  const blocking = results.violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact ?? null,
      nodes: violation.nodes.length,
    }));

  return {
    unexpected: blocking.filter((violation) => !known.includes(violation.id)),
    known: blocking.filter((violation) => known.includes(violation.id)),
  };
}

test.describe('Accessibility (axe)', () => {
  // The axe scan is CPU heavy and the shared site can be slow at peak times.
  test.describe.configure({ timeout: 180_000 });

  test('login page has no new serious or critical violations', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'id-ID', baseURL: ENV.baseURL });
    const page = await context.newPage();
    await page.goto('/login');
    await expect(page.getByTestId('login-email-input')).toBeVisible();

    const { unexpected } = await unexpectedViolations(page, KNOWN.login);
    await context.close();

    expect(unexpected, JSON.stringify(unexpected, null, 2)).toEqual([]);
  });

  test('product list has no new serious or critical violations', async ({ page }) => {
    await page.goto('/products');
    await expect(page.getByTestId('products-title')).toBeVisible();

    const { unexpected } = await unexpectedViolations(page, KNOWN['product-list']);

    expect(unexpected, JSON.stringify(unexpected, null, 2)).toEqual([]);
  });

  test('product form modal has no new serious or critical violations', async ({ page }) => {
    await page.goto('/products');
    await page.getByTestId('add-product-button-header').click();
    await expect(page.getByTestId('product-form')).toBeVisible();

    const { unexpected } = await unexpectedViolations(
      page,
      KNOWN['product-form'],
      '[data-testid="product-modal"]',
    );

    expect(unexpected, JSON.stringify(unexpected, null, 2)).toEqual([]);
  });
});
