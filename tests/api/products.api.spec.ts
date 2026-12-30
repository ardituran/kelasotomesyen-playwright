import { ENV } from '../../src/config/env';
import { ProductInput, productPayload, toIsoDate } from '../../src/data/products';
import { expect, test } from '../fixtures';

test.describe('Products API contract', () => {
  test('GET /products without a token returns 401', async ({ request }) => {
    const response = await request.get(`${ENV.apiURL}/products`);

    expect(response.status()).toBe(401);
    expect(await response.json()).toMatchObject({
      error: 'Bearer token wajib diisi melalui Authorize',
    });
  });

  test('GET /products with a malformed token returns 401', async ({ request }) => {
    const response = await request.get(`${ENV.apiURL}/products`, {
      headers: { Authorization: 'Bearer not-a-real-jwt' },
    });

    expect(response.status()).toBe(401);
  });

  test('POST /products without required fields returns 400 and names the missing fields', async ({
    productsApi,
  }) => {
    const response = await productsApi.create({});

    expect(response.status()).toBe(400);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain('Field wajib belum diisi');
    for (const field of ['name', 'description', 'price', 'stock', 'category', 'available_date']) {
      expect(body.error).toContain(field);
    }
  });

  test(
    'creates, reads, updates and deletes a product',
    { tag: '@smoke' },
    async ({ productsApi, runTag }) => {
      // Create, read, update, then delete the same product over HTTP.
      const payload = productPayload({ name: `${runTag}-api-crud`, price: 21_000 });

      const created = await productsApi.create(payload);
      expect(created.status()).toBe(201);
      const product = (await created.json()) as ProductInput & { id: string };
      expect(product).toMatchObject({
        name: payload.name,
        price: payload.price,
        stock: payload.stock,
        category: payload.category,
        available_date: payload.available_date,
      });

      const fetched = await productsApi.get(product.id);
      expect(fetched.status()).toBe(200);
      expect((await fetched.json()) as ProductInput).toMatchObject({ name: payload.name });

      const updated = await productsApi.update(product.id, {
        name: `${runTag}-api-crud-edited`,
        price: 22_000,
      });
      expect(updated.status()).toBe(200);
      expect(await updated.json()).toMatchObject({
        name: `${runTag}-api-crud-edited`,
        price: 22_000,
      });

      const deleted = await productsApi.remove(product.id);
      expect(deleted.status()).toBe(204);

      // A deleted product answers 404 on the next read.
      const afterDelete = await productsApi.get(product.id);
      expect(afterDelete.status()).toBe(404);
      expect(await afterDelete.json()).toMatchObject({ error: 'Produk tidak ditemukan' });
    },
  );

  test('keeps available_date exactly as sent', async ({ productsApi, runTag, seedProduct }) => {
    const date = toIsoDate(new Date(Date.UTC(2030, 0, 15)));
    const product = await seedProduct({ name: `${runTag}-api-date`, available_date: date });

    const fetched = await productsApi.get(product.id);
    expect(await fetched.json()).toMatchObject({ available_date: date });
  });

  test('GET /download/android without a token returns 401', async ({ request }) => {
    const response = await request.get(`${ENV.apiURL}/download/android`);
    expect(response.status()).toBe(401);
    expect(await response.json()).toMatchObject({
      error: 'Bearer token wajib diisi melalui Authorize',
    });
  });

  test('write requests without a token return 401', async ({ request }) => {
    const id = crypto.randomUUID();
    const payload = { name: 'tanpa-token', price: 1000, stock: 1 };
    const calls = [
      request.post(`${ENV.apiURL}/products`, { data: payload }),
      request.patch(`${ENV.apiURL}/products/${id}`, { data: payload }),
      request.delete(`${ENV.apiURL}/products/${id}`),
    ];

    for (const response of await Promise.all(calls)) {
      expect(response.status()).toBe(401);
      expect(await response.json()).toMatchObject({
        error: 'Bearer token wajib diisi melalui Authorize',
      });
    }
  });

  test('reading and updating an unknown product return 404', async ({ productsApi }) => {
    const id = crypto.randomUUID();
    const calls = [productsApi.get(id), productsApi.update(id, { name: 'tidak-ada' })];

    for (const response of await Promise.all(calls)) {
      expect(response.status()).toBe(404);
      expect(await response.json()).toMatchObject({ error: 'Produk tidak ditemukan' });
    }
  });

  test('deleting an unknown product still returns 204', async ({ productsApi }) => {
    // The endpoint is idempotent: a second delete of the same id is not an error.
    const response = await productsApi.remove(crypto.randomUUID());

    expect(response.status()).toBe(204);
  });
});
