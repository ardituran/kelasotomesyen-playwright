# Repo notes

Repo overview, FAQ, and docs index kept out of [README.md](../README.md).

## Repo card

- **What is this?** A Playwright + TypeScript test suite for `test.kelasotomesyen.com`, a small product-inventory training app.
- **What is it for?** A portfolio repo. It shows E2E tests, API tests, BDD, accessibility, and visual checks in one place.
- **How does it run?** Clone, run `npm ci`, install Chromium, fill `.env`, then run `npm test`. Steps are in [install.md](install.md).
- **What do I need?** Node.js 22 LTS or newer, npm, Git, and one test account on the site.
- **What are the limits?** No load testing, no real account creation, no server session logout. The site is shared and rate limited, so tests run with one worker.

### Frequently asked questions

**Why does a run stop with `429 Batas latihan tercapai`?** The site limits requests per minute. Wait one minute, set `WORKERS=1`, then run again. The API client already retries a `429` three times.

**Why do I see 57 tests but only 5 BDD scenarios?** The plain Playwright specs are the source of truth: 11 API tests, 40 UI tests, 5 BDD tests, and 1 auth setup. The BDD layer is a small teaching example that reuses the same page objects.

**Can I use an AI assistant on this repo?** Yes. Read [maintain-with-ai.md](maintain-with-ai.md) first. It lists ready-to-paste prompts and the files an AI must not touch.

## Docs

- [install.md](install.md): install, run, and troubleshooting steps in simple English.
- [how-it-works.md](how-it-works.md): the design, the folders, and how to read a red run in simple English.
- [how-it-works-id.md](how-it-works-id.md): cara pasang dan cara kerja repo dalam bahasa Indonesia casual.
- [maintain-with-ai.md](maintain-with-ai.md): how to change this repo with an AI assistant, with prompts and rules.
