# kelasotomesyen-playwright

[![Playwright tests](https://github.com/ardituran/kelasotomesyen-playwright/actions/workflows/playwright.yml/badge.svg)](https://github.com/ardituran/kelasotomesyen-playwright/actions/workflows/playwright.yml)

Playwright + TypeScript end-to-end suite for [test.kelasotomesyen.com](https://test.kelasotomesyen.com), a small product-inventory admin app with a Supabase backend.

The main suite is plain `@playwright/test`: page objects, fixtures, no reporting framework. A small BDD layer with `playwright-bdd` sits next to it, so both styles can be compared in one repo. The point is to show how the awkward parts of this app are handled, and how the same page objects serve both styles.

## Repo card

- **What is this?** A Playwright + TypeScript test suite for `test.kelasotomesyen.com`, a small product-inventory training app.
- **What is it for?** A portfolio repo. It shows E2E tests, API tests, BDD, accessibility, and visual checks in one place.
- **How does it run?** Clone, run `npm ci`, install Chromium, fill `.env`, then run `npm test`. Steps are in [docs/install.md](docs/install.md).
- **What do I need?** Node.js 22 LTS or newer, npm, Git, and one test account on the site.
- **What are the limits?** No load testing, no real account creation, no server session logout. The site is shared and rate limited, so tests run with one worker.

### Frequently asked questions

**Why does a run stop with `429 Batas latihan tercapai`?** The site limits requests per minute. Wait one minute, set `WORKERS=1`, then run again. The API client already retries a `429` three times.

**Why do I see 57 tests but only 5 BDD scenarios?** The plain Playwright specs are the source of truth: 11 API tests, 40 UI tests, 5 BDD tests, and 1 auth setup. The BDD layer is a small teaching example that reuses the same page objects.

**Can I use an AI assistant on this repo?** Yes. Read [docs/maintain-with-ai.md](docs/maintain-with-ai.md) first. It lists ready-to-paste prompts and the files an AI must not touch.

## Docs

- [docs/install.md](docs/install.md): install, run, and troubleshooting steps in simple English.
- [docs/how-it-works.md](docs/how-it-works.md): the design, the folders, and how to read a red run in simple English.
- [docs/cara-kerja-id.md](docs/cara-kerja-id.md): cara pasang dan cara kerja repo dalam bahasa Indonesia casual.
- [docs/maintain-with-ai.md](docs/maintain-with-ai.md): how to change this repo with an AI assistant, with prompts and rules.

## What this repo shows

1. **API data setup before the UI test.** Products are seeded through `POST /api/products` and removed afterwards, so UI tests start from a known state without clicking through a create form first.
2. **A custom datepicker, not `<input type=date>`.** `src/pages/date-picker.ts` drives the popover calendar: month navigation, day cells labelled in Indonesian (`24 Desember 2026`), today suffix handling, and the hidden ISO value (`YYYY-MM-DD`) the form actually submits.
3. **Negative and boundary cases taken from the real app.** Required-field validation, the custom `Harga, stok, dan tanggal tersedia wajib diisi` error, the price `step=1000` rule, and the stock badge thresholds (0 / 1–9 / 10+).
4. **Shared-environment hygiene.** Every run tags its data with a unique prefix and deletes it in fixture teardown, so parallel runs do not collide and the shared test site is left as it was found.

## Coverage

| Spec                               | What it checks                                                                                                                                                                                                                     |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/api/auth.api.spec.ts`       | Login returns a token; wrong password returns 400.                                                                                                                                                                                 |
| `tests/api/products.api.spec.ts`   | 401 without or with a malformed token, including write requests; 400 names missing fields; full create → read → update → delete; 404 for an unknown id on read and update; delete is idempotent; `available_date` stored verbatim. |
| `tests/ui/auth.spec.ts`            | Unauthenticated redirect, valid login, invalid login error, native empty-submit validation, logout.                                                                                                                                |
| `tests/ui/profile-photo.spec.ts`   | Profile modal open and close, non-image file rejected, PNG preview, remove photo, save to header avatar.                                                                                                                           |
| `tests/ui/download.spec.ts`        | "Unduh APK Android" downloads `kelas-otomesyen-testapp.apk` as a zip with a fresh login, and shows an alert when the request fails (endpoint stubbed).                                                                             |
| `tests/ui/api-docs.spec.ts`        | "API playground" opens Swagger in a new tab, lists the operations, loads without a session.                                                                                                                                        |
| `tests/ui/register.spec.ts`        | Register rules: mismatched passwords, disposable email addresses, terms checkbox must be ticked. No account is created.                                                                                                            |
| `tests/ui/product-crud.spec.ts`    | Create with datepicker date, edit, delete with native `window.confirm` (accepted and dismissed).                                                                                                                                   |
| `tests/ui/search-filter.spec.ts`   | Client-side search across pages, empty state, category filter.                                                                                                                                                                     |
| `tests/ui/pagination.spec.ts`      | Ten rows per page, next and previous page, page number buttons.                                                                                                                                                                    |
| `tests/ui/product-status.spec.ts`  | Stock badge at the 0, 1 and 10 boundaries (`Habis`, `Hampir Habis`, `Tersedia`).                                                                                                                                                   |
| `tests/ui/date-picker.spec.ts`     | Day selection updates label and hidden value; month navigation; popover closes after choosing.                                                                                                                                     |
| `tests/ui/validation.spec.ts`      | Missing date error, required fields, price multiple of 1000, negative price.                                                                                                                                                       |
| `tests/ui/mobile.spec.ts`          | Pixel 7 viewport: product list has no page-level horizontal scroll; add product modal fits inside the screen.                                                                                                                      |
| `tests/ui/summary-refresh.spec.ts` | Refresh button reloads the list; summary strip counts total, available and need-check products.                                                                                                                                    |
| `tests/ui/accessibility.spec.ts`   | axe scan on the login page, product list and product form; fails on any serious or critical finding not already known on the site.                                                                                                 |
| `tests/ui/visual.spec.ts`          | Pixel snapshot of the login page and the empty product form against baselines in `tests/ui/visual.spec.ts-snapshots/`.                                                                                                             |
| `features/*.feature`               | Five Gherkin scenarios (login, create, search, delete) that reuse the same page objects through step definitions in `tests/bdd/steps/`.                                                                                            |

57 tests in total: 11 API, 40 UI, 5 BDD, 1 auth setup.

### BDD layer

`features/login.feature` and `features/products.feature` hold the scenarios in simple English. Indonesian labels that belong to the page stay as they are: `Masuk`, `Hampir Habis`, `Belum ada produk yang cocok.`, and `Hapus produk ini? Tindakan ini tidak dapat dibatalkan.`

`playwright-bdd` turns each scenario into a Playwright test. `npm run bddgen` writes the generated tests to `.features-gen/` (gitignored), and every `npm test` / `npm run test:bdd` runs that step first. Step definitions call the same page objects as the plain specs. The plain suite stays the source of truth for coverage; the BDD files cover the four core flows as a learning example.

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
src/pages/                  login, register, products list, product form modal, datepicker, profile modal
tests/fixtures.ts           runTag, productsApi with cleanup, seedProduct
tests/auth.setup.ts         logs in once, saves storage state for UI tests
tests/api, tests/ui         the specs above
tests/ui/visual.spec.ts-snapshots/  PNG baselines for the visual tests
docs/how-it-works.md        full explanation for QA at any level
docs/install.md             install, run, and troubleshooting steps
docs/cara-kerja-id.md       the same guide in casual Indonesian
docs/maintain-with-ai.md    prompts and rules for changing this repo with AI
```

New here? Start with [docs/how-it-works.md](docs/how-it-works.md). To run the suite on your own laptop, follow [docs/install.md](docs/install.md).

Locators prefer `data-testid` and fall back to roles or labels where the app has no test id (login submit button, day cells which carry `role="gridcell"`).

## Running locally

The short version is below. The full guide with troubleshooting is in [docs/install.md](docs/install.md).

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

Workflow and run history: [Actions](https://github.com/ardituran/kelasotomesyen-playwright/actions/workflows/playwright.yml).

`.github/workflows/playwright.yml` runs the credential scan, lint, format check, typecheck and `npm test` with one worker on push to `main`, on pull requests and on manual dispatch. Credentials come from the `KLS_OTOMES_EMAIL` and `KLS_OTOMES_PASSWORD` repository secrets; the HTML report is uploaded as an artifact.

## Notes and limits

- The site is shared and owned by someone else. Tests create data with an `AUTO-<run>-<suffix>` prefix and delete it in teardown. Nothing is left behind on a normal run.
- No load or performance testing is pointed at this site.
- Credentials never live in the repo; `.env` is gitignored and only variable names appear in docs.

## License

ISC. See [LICENSE](LICENSE).
