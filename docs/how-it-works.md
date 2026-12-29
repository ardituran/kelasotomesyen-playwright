# How this repo works

This guide explains the repo from zero. It is written for QA at any level: a manual tester who just started with automation, and a senior who wants to judge the design. Read the first part for the big picture, then jump to the section you need.

- [1. What the app under test is](#1-what-the-app-under-test-is)
- [2. What this repo checks](#2-what-this-repo-checks)
- [3. How one test run flows](#3-how-one-test-run-flows)
- [4. A tour of the folders](#4-a-tour-of-the-folders)
- [5. Reading a test line by line](#5-reading-a-test-line-by-line)
- [6. Techniques used here, in plain words](#6-techniques-used-here-in-plain-words)
- [7. The BDD layer](#7-the-bdd-layer)
- [8. Visual snapshots](#8-visual-snapshots)
- [9. Accessibility checks](#9-accessibility-checks)
- [10. Mobile viewport checks](#10-mobile-viewport-checks)
- [11. CI, retries, and the HTML report](#11-ci-retries-and-the-html-report)
- [12. Reading a red run](#12-reading-a-red-run)
- [13. What is deliberately not covered](#13-what-is-deliberately-not-covered)
- [14. Glossary for new QAs](#14-glossary-for-new-qas)
- [15. Where to practise next](#15-where-to-practise-next)

## 1. What the app under test is

`test.kelasotomesyen.com` is a small product-inventory training app. It has a Supabase backend and these pages:

| Page          | What it does                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `/login`      | Signs in with email and password. A wrong password shows `Invalid login credentials`.                          |
| `/register`   | Creates a training account. Rejects disposable email addresses and a missing terms checkbox.                   |
| `/products`   | The main page: summary numbers, search, category filter, ten rows per page, add, edit, delete.                 |
| Profile modal | Opens from the avatar button. Demonstrates a file input for a profile photo. The preview stays in the browser. |
| `/api-docs`   | An interactive Swagger page for the API, linked from the top bar as "API playground".                          |

On `/products` there is also a button that downloads `kelas-otomesyen-testapp.apk`, a native `window.confirm` dialog before deleting, and a custom datepicker inside the product form.

The API lives at `https://api-test.kelasotomesyen.com/api`. It has `POST /login`, `POST /logout`, `GET /me`, and CRUD on `/products`. Two limits matter for tests:

1. **Rate limit.** Too many requests in a minute answer `429` with `Batas latihan tercapai. Coba lagi satu menit lagi.`
2. **Shared data.** The account and its products are shared with other people. Anything a test creates, it must also delete.

The site belongs to someone else. Tests treat it as read-mostly: they never fix, reset, or reconfigure it.

## 2. What this repo checks

There are 57 automated tests in four kinds. The plain Playwright suite is the source of truth for coverage. The other layers sit on top of it.

| Layer        | File pattern          | Tests | What it proves                                                                                                                                                                               |
| ------------ | --------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API contract | `tests/api/*.spec.ts` | 10    | Login rules, product CRUD over HTTP, 400 messages, 401 on bad or missing token, 404 on unknown id, idempotent delete.                                                                        |
| UI           | `tests/ui/*.spec.ts`  | 40    | Login, register rules, CRUD, datepicker, validation, search, filter, pagination, stock badges, summary cards, refresh, APK download, profile photo, API docs, mobile, accessibility, visual. |
| BDD          | `features/*.feature`  | 5     | The same page objects driven from Gherkin sentences, as a small teaching example.                                                                                                            |
| Auth setup   | `tests/auth.setup.ts` | 1     | Logs in once and saves the browser session for the UI tests.                                                                                                                                 |

## 3. How one test run flows

1. **`setup` project runs first.** `tests/auth.setup.ts` logs in through the login page and saves cookies and `localStorage` to `playwright/.auth/user.json`. The file is gitignored because it holds a real session token.
2. **UI and BDD projects depend on `setup`.** They reuse that saved session, so 40 UI tests do not log in 40 times. The login tests themselves clear the session on purpose with `test.use({ storageState: { cookies: [], origins: [] } })`.
3. **Each test gets its own fixtures.** `tests/fixtures.ts` adds:
   - `runTag`: a unique prefix like `AUTO-ab12cd`. Every product a test creates starts with it, so tests never collide and cleanup can find its own rows.
   - `productsApi`: a small typed client around the API. It deletes every product with the run prefix after the test, even when the test fails.
   - `seedProduct`: creates a product through `POST /products` before the test starts, so the UI test does not have to click through the create form just to have data.
4. **Teardown runs.** After each test, the fixture deletes its `runTag` products. A normal run leaves `0` products behind. The site checks in `tests/ui/summary-refresh.spec.ts` and in CI runs confirm this.
5. **Reports come out.** Playwright writes an HTML report in `playwright-report/` and keeps screenshots and videos only for failed tests. A trace is kept locally; CI runs with traces off (see section 11).

## 4. A tour of the folders

```
features/                       Gherkin scenarios in simple English
  login.feature                 2 scenarios: valid login, wrong password
  products.feature              3 scenarios: create, search, delete

src/
  config/env.ts                 BASE_URL, API_URL, credential check
  api/products-api.ts           typed client for /login and /products, retry on 429
  data/products.ts              category list, payload builder, Jakarta date helpers
  pages/
    login-page.ts               login form
    products-page.ts            list, table, search, filter, pagination, delete dialog
    product-form-modal.ts       add and edit form
    date-picker.ts              the custom calendar popover
    register-page.ts            the register form and its error box
    profile-modal.ts            the profile photo modal

tests/
  auth.setup.ts                 saves the session once
  fixtures.ts                   runTag, productsApi cleanup, seedProduct
  api/                          API contract specs
  ui/                           UI specs, one file per feature area
  ui/visual.spec.ts-snapshots/  two PNG baselines
  bdd/steps/                    step definitions that call the same page objects

.github/workflows/playwright.yml  CI: lint, format, typecheck, test, upload report
```

Rules the code follows:

- Locators prefer `data-testid`. When the app has none, they fall back to roles or labels.
- Specs never hardcode the base URL or credentials. They read `src/config/env.ts`.
- Page objects hold locators and actions. They do not hold assertions about business rules, except helper waits like `expectLoaded()`.
- Test names read like a sentence about behaviour, for example "keeps available_date exactly as sent".

## 5. Reading a test line by line

Here is a real test from `tests/ui/product-crud.spec.ts`, shortened:

```ts
test('creates a product with a date from the custom datepicker', async ({
  page,
  runTag,
  productsApi,
}) => {
  const products = new ProductsPage(page);
  await products.goto();
  await products.openCreateForm();

  const form = new ProductFormModal(page);
  await form.fill({ name: `${runTag}-ui-create`, price: '25000', stock: '5', category: 'Books' });
  await form.datePicker.pickDay(10);
  await form.submit();

  await expect(products.rowByName(`${runTag}-ui-create`)).toBeVisible();
  expect(await productsApi.findByName(`${runTag}-ui-create`)).not.toBeNull();
});
```

What each block does, in plain words:

1. `products.goto()` opens `/products` and waits until the page is ready.
2. `openCreateForm()` clicks `+ Tambah produk`.
3. `form.fill(...)` types into fields by `data-testid`.
4. `datePicker.pickDay(10)` opens the custom calendar, reads the day cells by `role="gridcell"`, clicks day 10, and stores the ISO date in the hidden input the form submits.
5. `submit()` saves.
6. The assertions check the same fact twice: once on screen (`rowByName`), once in the API (`findByName`). A UI bug that hides the save from the API, or the other way around, is caught.

If the test fails before cleanup, the `productsApi` fixture still deletes everything with that `runTag`.

## 6. Techniques used here, in plain words

| Term                   | What it means in this repo                                                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Page object            | A class that wraps one screen or component. Tests call `login.login(email, password)` instead of repeating six locators.                   |
| Fixture                | Setup code Playwright runs for a test and cleans up afterwards. `runTag` and `seedProduct` are fixtures.                                   |
| Seeding                | Creating test data directly through the API so the test starts from a known state. Faster and less brittle than clicking through forms.    |
| Teardown               | Deleting seeded data after the test. Here it matches on the `runTag` prefix.                                                               |
| Storage state          | Saved cookies and `localStorage`. It lets tests start already logged in.                                                                   |
| Auto-waiting assertion | `await expect(locator).toBeVisible()` retries until true or timeout. It replaces fixed sleeps.                                             |
| Native dialog          | `window.confirm` for delete. Playwright must register `page.once('dialog', ...)` before the click or the click hangs.                      |
| Trace                  | A recorded timeline of a failed run: DOM snapshots, network, console. Kept locally only; CI turns it off.                                  |
| Flaky                  | A test that passes and fails without code changes. The site is slow and rate limited, so timeouts and retries are tuned upward on purpose. |

Specific decisions worth knowing:

- **Retry on `429`.** `src/api/products-api.ts` wraps each request in `withRetry`. On a `429` it waits for the `Retry-After` header or 15, 30, then 45 seconds and tries again, up to three times. The tests do not hide the limit; they respect it.
- **One worker in CI.** CI sets `WORKERS=1`. Locally the default is 3. The site is small, and more parallel browsers cause timeouts rather than speed.
- **Cleanup by prefix.** The fixture does not track individual ids. It deletes by prefix so a test that crashed halfway still leaves the site clean.
- **Timeouts are generous.** The config sets 120 seconds per test. The accessibility spec gets 180 seconds because axe scans are slow on this site.
- **Date handling.** `src/data/products.ts` builds dates in `Asia/Jakarta` and formats them as `YYYY-MM-DD`, matching what the API stores.

## 7. The BDD layer

BDD here means Gherkin files written in plain sentences:

```gherkin
Scenario: Create a product from the form
  Given I am on the products page
  When I create a product with valid details
  Then the product appears in the list
```

`playwright-bdd` turns each `Scenario` into a normal Playwright test. The generated files go to `.features-gen/` (gitignored) and are rebuilt by `npm run bddgen`, which every `npm test` runs first.

Why only five scenarios? The plain suite is the source of truth for coverage. The feature files exist to show how the same page objects can serve both styles without duplicating logic. Five scenarios cover login, create, search, and delete, enough to compare the two styles side by side.

## 8. Visual snapshots

`tests/ui/visual.spec.ts` takes two screenshots: the login page and the empty product form. The first run stores baselines in `tests/ui/visual.spec.ts-snapshots/`. Later runs compare pixel by pixel and fail when the difference passes 1 percent.

- Animations are disabled and the locale is fixed to `id-ID` so screenshots stay repeatable.
- The baselines were recorded on Linux with Chromium, the same as CI.
- After an intentional UI change, update them with:

  ```bash
  npx playwright test tests/ui/visual.spec.ts --update-snapshots
  ```

Only stable, data-free screens are captured. A product table screenshot would change every time someone adds a row, which makes visual comparison noisy instead of useful.

## 9. Accessibility checks

`tests/ui/accessibility.spec.ts` runs axe on the login page, the product list, and the product form. It fails on serious or critical findings that are not already known.

The site has four known issues, listed in the `KNOWN` allowlist in that file: low contrast on the footer and subtitle, and a profile button whose visible label does not match its accessible name. They are recorded, not fixed, because the site belongs to someone else. If a new rule appears, the test turns red.

The form check scans only `[data-testid="product-modal"]`. Scanning the whole page was the main source of slow, flaky CI runs.

## 10. Mobile viewport checks

`tests/ui/mobile.spec.ts` runs with a Pixel 7 viewport (412 x 839). It checks two practical things:

1. The product list does not create horizontal scrolling on the page body.
2. The add product modal fits inside the viewport.

The table scrolls sideways inside its own container on a phone, which is allowed. Page-level overflow is not.

## 11. CI, retries, and the HTML report

`.github/workflows/playwright.yml` runs on every push to `main`, every pull request, and by hand through Run workflow. The steps are:

1. `npm ci`
2. Install Chromium with `--with-deps`
3. `npm run lint`, `npm run format:check`, `npm run typecheck`
4. `npm test` with `WORKERS=1`, only when both repo secrets exist
5. Upload `playwright-report/` as an artifact, kept 14 days

The two secrets are `KLS_OTOMES_EMAIL` and `KLS_OTOMES_PASSWORD`. Without them the workflow passes with a warning and skips the tests. The HTML report is an artifact only. There is no GitHub Pages site, because the report can show what was typed into the login form.

CI runs with `trace` set to `off`. A trace records request headers, including the `Authorization` bearer token for the test account. Anyone can download artifacts of a public repo, so the CI report holds only screenshots, video, and error context. Run a failing test locally and the trace is kept as usual.

CI gives each failing test one retry. Locally there are no retries, so flakiness shows up sooner.

## 12. Reading a red run

1. Open the repo on GitHub, then the Actions tab, then the red run.
2. Open the `e2e` job. The failing test name is in the `npm test` step.
3. Download the `playwright-report` artifact, unzip it, and open `index.html`.
4. In the report, click the red test. Read the error first, then open the screenshot, video, or error context. For a full trace, run the same test locally.
5. Common causes, from experience with this site:
   - **`429 Batas latihan tercapai`**: someone else used the site hard, or workers were too high. Wait a minute, keep `WORKERS=1`, run again.
   - **A field or button not found**: the site changed. Open the page, inspect the `data-testid`, update the page object.
   - **Visual mismatch**: CSS or markup changed. Check the diff image. Intentional: update the baseline. Accidental: report it.
   - **Accessibility rule appeared**: a new serious finding on the site. Add it to `KNOWN` only after a person reviews it.
   - **Timeout on axe scan**: raise the timeout in `accessibility.spec.ts`, or narrow the scan selector.

## 13. What is deliberately not covered

- **Load or performance testing.** Not pointed at this site. It is shared and rate limited.
- **Creating a real account.** The site cannot delete an account, so the register tests only cover the three rejection rules. A passing test must not leave an account behind.
- **Persisting the profile photo.** The preview and header avatar live in the browser only. The test covers the file input, the invalid file message, the preview, remove, and save in the header.
- **Server-side logout of every session, email flows, and Supabase admin work.** Out of scope for a portfolio suite on someone else's training site.
- **Accessibility rules below serious impact.** They are visible in axe output but do not fail the build, to keep the signal focused.

## 14. Glossary for new QAs

| Word                           | Simple meaning                                                                          |
| ------------------------------ | --------------------------------------------------------------------------------------- |
| Assertion                      | A check that must be true. `expect(...).toBe(...)`.                                     |
| Spec                           | A test file.                                                                            |
| Locator                        | A query for an element, for example `page.getByTestId('search-input')`.                 |
| `data-testid`                  | An attribute added to elements so tests can find them without depending on CSS or text. |
| Headless                       | A browser running without a visible window, used by default in CI.                      |
| `npx playwright test --headed` | Runs with a visible browser so you can watch.                                           |
| Artifact                       | A file a CI run attaches, here the HTML report.                                         |
| Seed                           | Test data created before a test.                                                        |
| `@smoke`                       | A tag on the six shortest happy-path tests. Run with `npm run test:smoke`.              |

## 15. Where to practise next

- **New to automation:** install the repo with [install.md](install.md), run `npm run test:smoke`, then open the HTML report and read three specs in this order: `auth.spec.ts`, `product-status.spec.ts`, `pagination.spec.ts`.
- **Comfortable with the basics:** add a test for a boundary the suite does not cover yet, for example the 1 MB photo limit message, and open a pull request.
- **Senior or reviewer:** look at `tests/fixtures.ts`, the retry logic in `src/api/products-api.ts`, and the allowlist in `tests/ui/accessibility.spec.ts`. Those three files hold the trade-offs this repo makes.
