import { expect } from '@playwright/test';
import { test as base } from 'playwright-bdd';
import { ProductsApi } from '../src/api/products-api';
import { ENV, assertCredentials } from '../src/config/env';
import { Product, ProductInput, productPayload } from '../src/data/products';

type Fixtures = {
  /** Unique prefix per test, so test data never collides on the shared site. */
  runTag: string;
  /** Authenticated API client, cleaned up automatically after the test. */
  productsApi: ProductsApi;
  /** Seeds one product through the API and returns it. */
  seedProduct: (overrides?: Partial<ProductInput>) => Promise<Product>;
};

export const test = base.extend<Fixtures>({
  // Playwright requires the destructuring pattern for fixtures with no dependencies.
  // eslint-disable-next-line no-empty-pattern
  runTag: async ({}, use) => {
    const suffix = Math.random().toString(36).slice(2, 6);
    await use(`AUTO-${Date.now().toString(36)}-${suffix}`);
  },

  productsApi: async ({ request, runTag }, use) => {
    assertCredentials();
    const api = new ProductsApi(request, ENV.apiURL);
    await api.authenticate(ENV.email, ENV.password);
    await use(api);
    // Cleanup must not turn a green test red, but leftover data on the shared
    // site should still be visible in the log.
    try {
      await api.deleteByPrefix(runTag);
    } catch (error) {
      try {
        await api.deleteByPrefix(runTag);
      } catch {
        console.warn(`[cleanup] produk berawalan ${runTag} mungkin tertinggal: ${String(error)}`);
      }
    }
  },

  seedProduct: async ({ productsApi, runTag }, use) => {
    let seeded = 0;
    await use(async (overrides = {}) => {
      seeded += 1;
      const payload = productPayload({
        name: overrides.name ?? `${runTag}-seed-${seeded}`,
        ...overrides,
      });
      return productsApi.createProduct(payload);
    });
  },
});

export { expect };
