# kelasotomesyen-playwright

Playwright + TypeScript end-to-end suite for [test.kelasotomesyen.com](https://test.kelasotomesyen.com), a small product-inventory admin app with a Supabase backend.

The suite is deliberately plain: `@playwright/test` only, page objects, fixtures, no BDD layer and no reporting framework. The point is to show how the awkward parts of this app are handled.

## What this repo shows

1. **API data setup before the UI test.** Products are seeded through `POST /api/products` and removed afterwards, so UI tests start from a known state without clicking through a create form first.
2. **A custom datepicker, not `<input type=date>`.** `src/pages/date-picker.ts` drives the popover calendar: month navigation, day cells labelled in Indonesian (`24 Desember 2026`), today suffix handling, and the hidden ISO value (`YYYY-MM-DD`) the form actually submits.
3. **Negative and boundary cases taken from the real app.** Required-field validation, the custom `Harga, stok, dan tanggal tersedia wajib diisi` error, the price `step=1000` rule, and the stock badge thresholds (0 / 1–9 / 10+).
4. **Shared-environment hygiene.** Every run tags its data with a unique prefix and deletes it in fixture teardown, so parallel runs do not collide and the shared test site is left as it was found.

## Coverage

| Spec                              | What it checks                                                                                                                           |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/api/auth.api.spec.ts`      | Login returns a token; wrong password returns 400.                                                                                       |
| `tests/api/products.api.spec.ts`  | 401 without or with a malformed token; 400 names missing fields; full create → read → update → delete; `available_date` stored verbatim. |
| `tests/ui/auth.spec.ts`           | Unauthenticated redirect, valid login, invalid login error, native empty-submit validation, logout.                                      |
| `tests/ui/product-crud.spec.ts`   | Create with datepicker date, edit, delete with native `window.confirm` (accepted and dismissed).                                         |
| `tests/ui/search-filter.spec.ts`  | Client-side search across pages, empty state, category filter.                                                                           |
| `tests/ui/pagination.spec.ts`     | Ten rows per page, next and previous page.                                                                                               |
| `tests/ui/product-status.spec.ts` | Stock badge at the 0, 1 and 10 boundaries (`Habis`, `Hampir Habis`, `Tersedia`).                                                         |
| `tests/ui/date-picker.spec.ts`    | Day selection updates label and hidden value; month navigation; popover closes after choosing.                                           |
| `tests/ui/validation.spec.ts`     | Missing date error, required fields, price multiple of 1000, negative price.                                                             |
| `tests/ui/accessibility.spec.ts`  | axe scan on the login page, product list and product form; fails on any serious or critical finding not already known on the site.       |

31 tests in total: 7 API, 23 UI, 1 auth setup.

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
playwright.config.ts        setup → api, chromium (UI, depends on setup)
src/config/env.ts           BASE_URL, API_URL, credential check
src/api/products-api.ts     thin typed client for /login and /products
src/data/products.ts        categories, payload builder, Jakarta date helpers
src/pages/                  login, products list, product form modal, datepicker
tests/fixtures.ts           runTag, productsApi with cleanup, seedProduct
tests/auth.setup.ts         logs in once, saves storage state for UI tests
tests/api, tests/ui         the specs above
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
npm test                # everything
npm run test:api        # API contract only
npm run test:ui         # UI only (runs the login setup first)
npm run test:smoke      # tests tagged @smoke only
npm run report          # open the HTML report
```

`WORKERS` overrides the default of 3 parallel workers. Keep it low: the test site is small and a high worker count makes tests time out rather than run faster.

## CI

`.github/workflows/playwright.yml` runs typecheck, lint, format check and the full suite on push to `main`, on pull requests and on manual dispatch. Credentials come from the `KLS_OTOMES_EMAIL` and `KLS_OTOMES_PASSWORD` repository secrets; the HTML report is uploaded as an artifact.

## Notes and limits

- The site is shared and owned by someone else. Tests create data with an `AUTO-<run>-<suffix>` prefix and delete it in teardown. Nothing is left behind on a normal run.
- No load or performance testing is pointed at this site.
- Credentials never live in the repo; `.env` is gitignored and only variable names appear in docs.
