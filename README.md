# kelasotomesyen-playwright

Playwright + TypeScript end-to-end suite for [test.kelasotomesyen.com](https://test.kelasotomesyen.com), a small product-inventory admin app with a Supabase backend.

The main suite is plain `@playwright/test`: page objects, fixtures, no reporting framework. A small BDD layer with `playwright-bdd` sits next to it, so both styles can be compared in one repo. The point is to show how the awkward parts of this app are handled, and how the same page objects serve both styles.

## What this repo shows

1. **API data setup before the UI test.** Products are seeded through `POST /api/products` and removed afterwards, so UI tests start from a known state without clicking through a create form first.
2. **A custom datepicker, not `<input type=date>`.** `src/pages/date-picker.ts` drives the popover calendar: month navigation, day cells labelled in Indonesian (`24 Desember 2026`), today suffix handling, and the hidden ISO value (`YYYY-MM-DD`) the form actually submits.
3. **Negative and boundary cases taken from the real app.** Required-field validation, the custom `Harga, stok, dan tanggal tersedia wajib diisi` error, the price `step=1000` rule, and the stock badge thresholds (0 / 1–9 / 10+).
4. **Shared-environment hygiene.** Every run tags its data with a unique prefix and deletes it in fixture teardown, so parallel runs do not collide and the shared test site is left as it was found.

## Coverage

| Spec                              | What it checks                                                                                                                                                                                                                                                              |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/api/auth.api.spec.ts`      | Login returns a token; wrong password returns 400.                                                                                                                                                                                                                          |
| `tests/api/products.api.spec.ts`  | 401 without or with a malformed token; 400 names missing fields; full create → read → update → delete; `available_date` stored verbatim.                                                                                                                                    |
| `tests/ui/auth.spec.ts`           | Unauthenticated redirect, valid login, invalid login error, native empty-submit validation, logout.                                                                                                                                                                         |
| `tests/ui/product-crud.spec.ts`   | Create with datepicker date, edit, delete with native `window.confirm` (accepted and dismissed).                                                                                                                                                                            |
| `tests/ui/search-filter.spec.ts`  | Client-side search across pages, empty state, category filter.                                                                                                                                                                                                              |
| `tests/ui/pagination.spec.ts`     | Ten rows per page, next and previous page.                                                                                                                                                                                                                                  |
| `tests/ui/product-status.spec.ts` | Stock badge at the 0, 1 and 10 boundaries (`Habis`, `Hampir Habis`, `Tersedia`).                                                                                                                                                                                            |
| `tests/ui/date-picker.spec.ts`    | Day selection updates label and hidden value; month navigation; popover closes after choosing.                                                                                                                                                                              |
| `tests/ui/validation.spec.ts`     | Missing date error, required fields, price multiple of 1000, negative price.                                                                                                                                                                                                |
| `tests/ui/accessibility.spec.ts`  | axe scan on the login page, product list and product form; fails on any serious or critical finding not already known on the site.                                                                                                                                          |
| `tests/ui/visual.spec.ts`         | Pixel snapshot of the login page and the empty product form against baselines in `tests/ui/visual.spec.ts-snapshots/`.                                                                                                                                                      |
| `features/*.feature`              | 15 Gherkin scenarios: login, logout, create, edit, delete (accepted and dismissed), search, category filter, required-date error, calendar month navigation, and a stock boundary outline. They reuse the same page objects through step definitions in `tests/bdd/steps/`. |

48 tests in total: 7 API, 25 UI, 15 BDD, 1 auth setup.

### BDD layer

`features/login.feature` and `features/products.feature` hold the scenarios in simple English. Indonesian labels that belong to the page stay as they are: `Masuk`, `Hampir Habis`, `Belum ada produk yang cocok.`, and `Hapus produk ini? Tindakan ini tidak dapat dibatalkan.`

`playwright-bdd` turns each scenario into a Playwright test. `npm run bddgen` writes the generated tests to `.features-gen/` (gitignored), and every `npm test` / `npm run test:bdd` runs that step first. Step definitions call the same page objects as the plain specs. The plain suite stays the source of truth for coverage. The BDD files cover the main UI flows as a learning example, and they run in CI with the rest.

Tests marked `@smoke` cover the shortest happy path: API login, API create, UI login, UI create, and search. Run them with `npm run test:smoke`.

### Known accessibility findings

The shared test site currently has these serious findings. They are recorded in `tests/ui/accessibility.spec.ts` so they do not break the build, and the test fails when a new rule appears.

| Page         | Rule                                                     | What it is                                                |
| ------------ | -------------------------------------------------------- | --------------------------------------------------------- |
| Login        | `color-contrast`                                         | Footer text is too light against its background.          |
| Product list | `color-contrast`                                         | Subtitle text is just under the contrast limit.           |
| Product list | `label-content-name-mismatch`                            | The profile button label does not match its visible text. |
| Product form | both of the above, plus the same subtitle contrast issue |                                                           |

## Layout

```
playwright.config.ts        setup → api, bdd, chromium (UI and bdd depend on setup)
features/                   Gherkin scenarios in simple English
tests/bdd/steps/            step definitions for the scenarios
src/config/env.ts           BASE_URL, API_URL, credential check
src/api/products-api.ts     thin typed client for /login and /products
src/data/products.ts        categories, payload builder, Jakarta date helpers
src/pages/                  login, products list, product form modal, datepicker
tests/fixtures.ts           runTag, productsApi with cleanup, seedProduct
tests/auth.setup.ts         logs in once, saves storage state for UI tests
tests/api, tests/ui         the specs above
tests/ui/visual.spec.ts-snapshots/  PNG baselines for the visual tests
```

Locators prefer `data-testid` and fall back to roles or labels where the app has no test id (login submit button, day cells which carry `role="gridcell"`).

## Running locally

```bash
npm install
npx playwright install chromium

cp .env.example .env    # fill in KLS_OTOMES_EMAIL and KLS_OTOMES_PASSWORD

npm run typecheck
npm run lint            # ESLint
npm run format:check    # Prettier check, format fixes with npm run format
npm test                # everything, generates BDD tests first
npm run test:api        # API contract only
npm run test:ui         # UI only (runs the login setup first)
npm run test:bdd        # BDD scenarios only
npm run bddgen          # regenerate .features-gen without running tests
npm run test:smoke      # tests tagged @smoke only
npm run report          # open the HTML report
```

`WORKERS` overrides the default of 3 parallel workers. Keep it low: the test site is small, and a high worker count makes tests time out rather than run faster.

The shared site also rate limits requests and answers `429` with "Batas latihan tercapai". The API helper waits and retries up to three times on a `429`, and CI runs with `WORKERS=1` so the browser stays under the limit.

Visual baselines were recorded on Linux with Chromium. If a snapshot fails after an intentional UI change, regenerate it with `npx playwright test tests/ui/visual.spec.ts --update-snapshots`. A small pixel difference is tolerated through `maxDiffPixelRatio: 0.01`.

## CI

`.github/workflows/playwright.yml` runs lint, format check, typecheck and `npm test` with one worker on push to `main`, on pull requests and on manual dispatch. Credentials come from the `KLS_OTOMES_EMAIL` and `KLS_OTOMES_PASSWORD` repository secrets; the HTML report is uploaded as an artifact.

## Notes and limits

- The site is shared and owned by someone else. Tests create data with an `AUTO-<run>-<suffix>` prefix and delete it in teardown. Nothing is left behind on a normal run.
- No load or performance testing is pointed at this site.
- Credentials never live in the repo; `.env` is gitignored and only variable names appear in docs.
