# Maintain this repo with AI

This guide shows how to use an AI assistant (ChatGPT, Claude, Gemini, or Copilot in VS Code) to change this repo safely. Read the rules before you paste anything.

## 1. Open the repo in VS Code

```bash
git clone https://github.com/ardituran/kelasotomesyen-playwright.git
cd kelasotomesyen-playwright
code .
```

Then run `npm ci` and `cp .env.example .env`, and fill in your two account values. The full setup steps are in [install.md](install.md).

## 2. Ready-to-paste prompts

### Explain the repo

```
Read README.md and docs/how-it-works.md in this repo.
Explain in simple English, in 10 lines:
- what this repo tests
- how one test run flows
- which files a new test touches
Do not change any file.
```

### Add a test for a new flow

```
I want to add a new test to this Playwright + TypeScript repo.
Flow to cover: [describe the steps and the expected result].
Rules:
- Use the existing page objects in src/pages. Add a method there if a step is missing.
- Locators prefer data-testid, then role or label.
- Tag each created product with the runTag fixture, so teardown deletes it.
- No fixed sleeps. Use auto-waiting assertions.
- Do not edit .env, playwright/.auth/user.json, or package.json.
Show me the plan first, then the diff. Do not commit.
```

### Explain why a test is red

```
This test failed: [paste the test name and the error message].
Read the spec, the page object it uses, and playwright.config.ts.
List the 3 most likely causes in order, with the file and line to check.
Do not change code until I pick one cause.
```

## 3. Rules: what the AI must not touch

- Never let the AI read or edit `.env`. It holds your test account.
- Never let the AI edit `playwright/.auth/user.json`. It holds a live session token.
- Never let the AI change the base URL or the credentials in `src/config/env.ts`.
- Never let the AI weaken or delete an assertion just to make a test pass.
- Never let the AI add fixed `waitForTimeout` calls. Use auto-waiting assertions.
- Never let the AI commit, push, or open a pull request. You do that yourself.

## 4. Check the result before you commit

1. `npm run typecheck` and `npm run lint` must pass.
2. Run the affected spec: `npx playwright test tests/ui/<file>.spec.ts --headed`.
3. Run the whole suite with `WORKERS=1 npm test`. It should end with `57 passed` plus any test you added.
4. Check that no product is left behind. On `/products`, search `AUTO-`. The list should be empty.
5. Read `git diff` line by line. Reject any change you did not ask for.
6. Commit on a new branch, push, and open a pull request. Merging is the owner's call.

If the AI gives you code that skips a check or hides an error, reject it and ask again.
