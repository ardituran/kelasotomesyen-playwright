import { ENV, assertCredentials } from '../../src/config/env';
import { ProductsApi } from '../../src/api/products-api';
import { expect, test } from '../fixtures';

test.describe('Authentication API', () => {
  test(
    'POST /login returns an access token for valid credentials',
    { tag: '@smoke' },
    async ({ request }) => {
      assertCredentials();
      const api = new ProductsApi(request, ENV.apiURL);

      const response = await api.login(ENV.email, ENV.password);

      expect(response.status()).toBe(200);
      const body = (await response.json()) as { access_token?: string; token_type?: string };
      expect(body.access_token).toEqual(expect.any(String));
      expect(body.access_token?.split('.')).toHaveLength(3);
      expect(body.token_type).toBe('bearer');
    },
  );

  test('POST /login rejects a wrong password with 400', async ({ request }) => {
    assertCredentials();
    const api = new ProductsApi(request, ENV.apiURL);

    const response = await api.login(ENV.email, 'definitely-not-the-password');

    expect(response.status()).toBe(400);
    expect(await response.json()).toMatchObject({ error: 'Invalid login credentials' });
  });
});
