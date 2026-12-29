import 'dotenv/config';
import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';

const baseURL = process.env.BASE_URL ?? 'https://test.kelasotomesyen.com';

// playwright-bdd turns the Gherkin files in features/ into Playwright tests
// inside .features-gen/ before each run.
const bddTestDir = defineBddConfig({
  features: ['features/**/*.feature'],
  steps: ['tests/bdd/steps/**/*.ts', 'tests/fixtures.ts'],
  outputDir: '.features-gen',
});

export default defineConfig({
  timeout: 120_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // The shared test site is small and the machine running this repo has a
  // limited browser budget, so keep parallelism modest and configurable.
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : 3,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    // A trace records request headers, including the Authorization bearer
    // token. Artifacts of this public repo are readable by anyone, so traces
    // stay local and CI keeps screenshots, video, and the error context.
    trace: process.env.CI ? 'off' : 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testDir: './tests',
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: 'api',
      testDir: './tests/api',
    },
    {
      name: 'bdd',
      testDir: bddTestDir,
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user.json',
      },
    },
    {
      name: 'chromium',
      testDir: './tests/ui',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/user.json',
      },
    },
  ],
});
