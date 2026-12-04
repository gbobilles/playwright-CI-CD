# Playwright framework

TypeScript Playwright framework with GitHub Actions CI/CD, failure artifacts and a nightly regression build.

## Structure

```
.github/workflows/
  playwright.yml     # CI on push / PR / manual — typecheck, sharded tests, merged report
  nightly.yml        # Nightly full regression across all browsers + issue on failure
fixtures/test.ts     # Custom `test` with page-object fixtures
pages/               # Page Object Model (BasePage, TodoPage)
tests/e2e/           # UI tests (run on chromium/firefox/webkit/mobile-chrome)
tests/api/           # API tests (run on the `api` project)
utils/               # Test-data helpers
playwright.config.ts
```

## Run locally

```bash
npm ci
npx playwright install --with-deps
cp .env.example .env

npm test                 # everything
npm run test:chromium    # one browser
npm run test:smoke       # tests tagged @smoke
npm run test:regression  # tests tagged @regression
npm run test:api         # API tests only
npm run test:ui          # interactive UI mode
npm run report           # open last HTML report
```

## CI/CD (`playwright.yml`)

| Trigger | What runs |
|---|---|
| Push / PR to `main` or `develop` | Typecheck → Chromium + API tests, split across 2 shards |
| Manual (**Run workflow**) | Pick a project (`chromium`, `firefox`, `webkit`, `mobile-chrome`, `api`, `all`) and an optional `grep` such as `@smoke` |

- Browsers are cached between runs.
- Results show inline on the PR (`github` reporter) and as JUnit XML.
- Retries: 2 in CI, 0 locally. `test.only` fails the build in CI.
- A newer push to the same branch cancels the run in progress.

## Artifacts on failure

Playwright keeps **screenshots, videos and traces only for failed tests** (`only-on-failure` / `retain-on-failure`).
When a run fails, GitHub uploads:

| Artifact | Contents | Retention |
|---|---|---|
| `failure-artifacts-*` | `test-results/`: screenshots, videos, `trace.zip` | 14 days |
| `playwright-report` | Merged HTML report from all shards | 14 days |
| `nightly-report-<project>` | Nightly HTML report | 30 days |
| `nightly-failures-<project>` | Nightly screenshots, videos, traces | 30 days |

Open a trace: `npx playwright show-trace trace.zip`, or drag it onto https://trace.playwright.dev.

## Nightly build (`nightly.yml`)

- Runs every day at **02:00 Asia/Manila** (`cron: '0 18 * * *'`; GitHub cron is UTC). Edit the cron line to change it.
- Full regression on `chromium`, `firefox`, `webkit`, `mobile-chrome` and `api` in parallel. One failing browser doesn't stop the others.
- If the scheduled run fails, it opens a GitHub issue labelled `nightly-failure`, or comments on the existing open one.
- Can also be started by hand from the Actions tab.
- **Emails a summary after every nightly run, passed or failed**, to `gbobille@gmail.com` and `gbobille@yahoo.com`.
  The email has a pass/fail table per project, the list of failed tests with their first error line, and a link to the run.

### Email setup

Add these repository **Secrets** (Settings → Secrets and variables → Actions → Secrets):

| Secret | Gmail example |
|---|---|
| `MAIL_SERVER` | `smtp.gmail.com` |
| `MAIL_PORT` | `465` |
| `MAIL_USERNAME` | the sending Gmail address |
| `MAIL_PASSWORD` | a Gmail **App password** (Google Account → Security → 2-Step Verification → App passwords), not your normal password |

To change who gets the email without editing the workflow, set a repository **Variable** `NIGHTLY_EMAIL_TO` to a comma-separated list.
- Note: GitHub turns off scheduled workflows after 60 days with no repository activity.

## Configuration

Set these as repository **Variables** (Settings → Secrets and variables → Actions → Variables):

| Variable | Default |
|---|---|
| `BASE_URL` | `https://demo.playwright.dev` |
| `API_BASE_URL` | `https://jsonplaceholder.typicode.com` |

Put credentials in **Secrets** and pass them to the test step with `env:`.

## Adding tests

1. Add a page object in `pages/` (extend `BasePage`).
2. Register it as a fixture in `fixtures/test.ts`.
3. Write specs in `tests/e2e/` importing `{ test, expect }` from `fixtures/test`.
4. Tag with `@smoke` or `@regression` in the title.
