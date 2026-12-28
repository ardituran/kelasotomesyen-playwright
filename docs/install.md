# Install and run this repo

Follow these steps on a laptop to run the suite yourself. You need about 10 minutes for the first setup.

## 1. What you need

| Tool               | Version used here          | Check            |
| ------------------ | -------------------------- | ---------------- |
| Node.js            | 22 LTS or newer (24 works) | `node -v`        |
| npm                | Ships with Node            | `npm -v`         |
| Git                | Any recent version         | `git --version`  |
| VS Code (optional) | Any recent version         | `code --version` |

A Chromium browser is not on the list on purpose. Playwright downloads its own copy in step 3.

## 2. Clone the repo

```bash
git clone https://github.com/ardituran/kelasotomesyen-playwright.git
cd kelasotomesyen-playwright
```

If you do not have push access, clone your own fork instead.

## 3. Install dependencies and the browser

```bash
npm ci
npx playwright install chromium
```

On Linux, if browser libraries are missing, add the system packages once:

```bash
sudo npx playwright install-deps chromium
```

`npm ci` installs the exact versions from `package-lock.json`. Use `npm ci` rather than `npm install` so your local run matches CI.

## 4. Add your test account

The suite needs one account on `test.kelasotomesyen.com`. You can create your own through the register page, or use an account someone shared with you.

```bash
cp .env.example .env
```

Then edit `.env`:

```
KLS_OTOMES_EMAIL=your-account@example.com
KLS_OTOMES_PASSWORD=your-password
```

Rules for `.env`:

- It is gitignored. Never commit it, never paste its contents into an issue, a chat, or a screenshot.
- Leave `BASE_URL` and `API_URL` as they are unless you point the suite at another environment.
- Without these two values the tests skip with a clear message. The login tests call `assertCredentials()` first.

## 5. Run the suite

```bash
npm test                # everything, 55 tests, about 10 minutes on one worker
npm run test:smoke      # 6 shortest happy-path tests, good first run
npm run test:api        # API contract only, under a minute
npm run test:ui         # UI only, runs the login setup first
npm run test:bdd        # Gherkin scenarios only
```

On a laptop the default is 3 parallel workers. For a stable run that matches CI:

```bash
WORKERS=1 npm test
```

The site rate limits bursts with `429 Batas latihan tercapai`. The API client retries three times on `429`, and `WORKERS=1` keeps the browser under the limit. A full one-worker run takes about 11 minutes and should end with `55 passed`.

## 6. Other everyday commands

```bash
npm run lint            # ESLint
npm run format          # fix formatting with Prettier
npm run format:check    # check formatting only
npm run typecheck       # TypeScript check without running tests
npm run bddgen          # rebuild .features-gen without running tests
npm run report          # open the last HTML report
```

Useful Playwright flags:

```bash
npx playwright test --project=chromium --headed     # watch the browser
npx playwright test --project=chromium --ui         # UI mode, step through a test
npx playwright test --debug                         # pause and inspect
npx playwright test tests/ui/pagination.spec.ts     # one file
npx playwright test -g "datepicker"                 # tests whose name matches
```

## 7. First run checklist

After step 5 you should see:

- `55 passed` and no leftover products on the site.
- A folder `playwright-report/` with `index.html`. Open it with `npm run report`.
- A file `playwright/.auth/user.json`. It holds a live session token. It is gitignored, so do not share or commit it.

## 8. Troubleshooting

| Symptom                                                 | Cause                                                   | Fix                                                                                                                            |
| ------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `Executable doesn't exist at .../chrome-headless-shell` | The browser was not installed or Playwright was updated | `npx playwright install chromium`                                                                                              |
| Tests skip with a message about credentials             | `.env` is missing or empty                              | Redo step 4                                                                                                                    |
| `Invalid login credentials` in a test                   | Wrong email or password in `.env`                       | Check the account on the site, fix `.env`                                                                                      |
| `429 Batas latihan tercapai`                            | The site's per-minute budget is used up                 | Wait a minute, use `WORKERS=1`, run again                                                                                      |
| A test times out on a slow network                      | The site is slow or was busy                            | Run that test alone first; raise the config timeout only if it repeats                                                         |
| Visual test fails with a pixel diff                     | CSS or markup changed, or the OS fonts differ           | On non-Linux machines a small diff is expected. Read the diff image; update baselines only for intentional changes (see below) |
| `bddgen` or `.features-gen` errors                      | Generated files are stale                               | `npm run bddgen` then rerun                                                                                                    |
| A run crashed and left products behind                  | Cleanup did not finish                                  | Open `/products`, search `AUTO-`, delete the leftovers, then rerun                                                             |

## 9. Updating visual baselines

Baselines in `tests/ui/visual.spec.ts-snapshots/` were recorded on Linux with Chromium, which is what CI uses. Update them only for an intentional UI change:

```bash
npx playwright test tests/ui/visual.spec.ts --update-snapshots
```

Commit the new PNG files in the same pull request as the change.

## 10. Running the same suite on GitHub Actions

Nothing to install. Push to `main`, open a pull request, or start the workflow by hand from the Actions tab.

1. The repo needs two secrets under Settings, Secrets and variables, Actions: `KLS_OTOMES_EMAIL` and `KLS_OTOMES_PASSWORD`.
2. Without the secrets the workflow passes with a warning and skips the tests.
3. Every run uploads the HTML report as the `playwright-report` artifact, kept 14 days. Download and unzip it, then open `index.html`.
4. CI runs with `WORKERS=1`. Change the workflow file only if you know the site can take more.

## 11. Next reading

- [how-it-works.md](how-it-works.md) explains the design, the layers, and how to read a failing run.
- `README.md` has the short version and the coverage table.
