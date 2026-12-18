export const ENV = {
  baseURL: process.env.BASE_URL ?? 'https://test.kelasotomesyen.com',
  apiURL: process.env.API_URL ?? 'https://api-test.kelasotomesyen.com/api',
  email: process.env.KLS_OTOMES_EMAIL ?? '',
  password: process.env.KLS_OTOMES_PASSWORD ?? '',
};

/**
 * Fails with a readable message when the test account is missing, so a fresh
 * clone points the reader at .env.example instead of a cryptic 400.
 */
export function assertCredentials(): void {
  const missing = (['KLS_OTOMES_EMAIL', 'KLS_OTOMES_PASSWORD'] as const).filter(
    (key) => !process.env[key],
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill in the test account.`,
    );
  }
}
