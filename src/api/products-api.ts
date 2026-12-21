import { APIRequestContext, APIResponse } from '@playwright/test';
import { Product, ProductInput } from '../data/products';

/**
 * Thin wrapper around the Product Lab REST API.
 * Used for test data seeding and for contract checks on the API itself.
 */
export class ProductsApi {
  private token = '';

  constructor(
    private readonly request: APIRequestContext,
    private readonly baseURL: string,
  ) {}

  async login(email: string, password: string): Promise<APIResponse> {
    return this.request.post(`${this.baseURL}/login`, { data: { email, password } });
  }

  async authenticate(email: string, password: string): Promise<void> {
    const response = await this.login(email, password);
    if (!response.ok()) {
      throw new Error(`API login failed: ${response.status()} ${await response.text()}`);
    }
    const body = (await response.json()) as { access_token: string };
    this.token = body.access_token;
  }

  async list(): Promise<APIResponse> {
    return this.withRetry(() =>
      this.request.get(`${this.baseURL}/products`, { headers: this.headers() }),
    );
  }

  async get(id: string): Promise<APIResponse> {
    return this.withRetry(() =>
      this.request.get(`${this.baseURL}/products/${id}`, { headers: this.headers() }),
    );
  }

  async create(product: Partial<ProductInput>): Promise<APIResponse> {
    return this.withRetry(() =>
      this.request.post(`${this.baseURL}/products`, {
        headers: this.headers(),
        data: product,
      }),
    );
  }

  async update(id: string, patch: Partial<ProductInput>): Promise<APIResponse> {
    return this.withRetry(() =>
      this.request.patch(`${this.baseURL}/products/${id}`, {
        headers: this.headers(),
        data: patch,
      }),
    );
  }

  async remove(id: string): Promise<APIResponse> {
    return this.withRetry(() =>
      this.request.delete(`${this.baseURL}/products/${id}`, { headers: this.headers() }),
    );
  }

  async createProduct(product: ProductInput): Promise<Product> {
    const response = await this.create(product);
    if (response.status() !== 201) {
      throw new Error(`Seed failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()) as Product;
  }

  async listProducts(): Promise<Product[]> {
    const response = await this.list();
    if (!response.ok()) {
      throw new Error(`Listing products failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()) as Product[];
  }

  /**
   * Removes every product whose name starts with the given prefix.
   * Tests name their own data with a unique run tag, so cleanup never
   * touches rows created by other people on the shared test site.
   */
  async deleteByPrefix(prefix: string): Promise<number> {
    const products = await this.listProducts();
    const mine = products.filter((product) => product.name.startsWith(prefix));
    for (const product of mine) {
      await this.remove(product.id);
    }
    return mine.length;
  }

  /**
   * The shared site answers 429 with "Batas latihan tercapai" when the class
   * exceeds its request budget. Wait and try again instead of failing the test.
   */
  private async withRetry(send: () => Promise<APIResponse>): Promise<APIResponse> {
    let response = await send();
    for (let attempt = 1; attempt <= 3 && response.status() === 429; attempt += 1) {
      const retryAfter = Number(response.headers()['retry-after']);
      const waitMs = retryAfter > 0 ? retryAfter * 1000 : attempt * 15_000;
      console.warn(`[api] 429 rate limit, waiting ${Math.round(waitMs / 1000)}s`);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      response = await send();
    }
    return response;
  }

  private headers(): Record<string, string> {
    return { Authorization: `Bearer ${this.token}` };
  }
}
