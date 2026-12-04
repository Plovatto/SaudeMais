# Contributing

By taking part, you agree to follow the [code of conduct](CODE_OF_CONDUCT.md).

## Reporting issues

Open an [issue](https://github.com/Plovatto/SaudeMais/issues) describing the problem, the steps to reproduce it and the expected behavior. Security flaws must be reported through the [security policy](SECURITY.md).

## Organization

Work is planned on the [project board](https://github.com/users/Plovatto/projects/2). Each task is an issue linked to the milestone of its phase, and each issue maps to one branch and one pull request.

## Submitting changes

1. Create a branch from an up-to-date `main`, prefixed with the type of change: `feature/`, `fix/`, `chore/`, `docs/`, `test/`, `refactor/`, `perf/` or `ci/`. Example: `feature/book-appointment`.
2. Write commits in the [gitmoji](https://gitmoji.dev/) style with [Conventional Commits](https://www.conventionalcommits.org/), in English and lowercase, for example `:bug: fix: keep the booking form filled when the slot is taken`.
3. New features and fixes must come with tests.
4. Before opening the pull request, run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.
5. Open the pull request against `main` following the template (what was done, details and tests) and link the issue with `Closes #n`. Its title follows the same format as the commits, and a check validates it.
6. Pull requests are merged with a merge commit, after CI passes.

## API contract

The front end uses a versioned copy of the API contract in `src/lib/api/openapi.json`, and the types in `src/lib/api/schema.d.ts` are generated from it with `npm run api:types`. When the API changes, update the copy (from `/docs/openapi.json` of the deployed API) and generate the types in the same PR that uses the change. CI fails if the types do not match the copy.

## Dependency updates

Dependabot pull requests (`dependabot/...`) are the exception to the branch naming and linked issue rules: they are merged once CI passes. Patch and minor updates turn on auto-merge by themselves, so GitHub merges them as soon as the required checks pass; major updates wait for review.

## End-to-end tests

The tests in `e2e/` cover three flows on Chromium and WebKit, at 402 px and 1280 px, and fail if axe finds a serious or critical violation. They need the [API](https://github.com/Plovatto/API-SaudeMais) running at `http://localhost:3001` with a disposable database, never the production one. In the API folder, with `.env` created from `.env.example` and pointing to that database:

```env
NODE_ENV=development
CORS_ORIGIN=http://localhost:4173
APP_PUBLIC_URL=http://localhost:4173
MAIL_DRIVER=console
ADMIN_EMAIL=admin@e2e.test
ADMIN_PASSWORD=a-long-test-password
```

```bash
npm run db:seed
npm run dev
```

In the front-end folder, install the browsers once and run the tests with the same administrator credentials:

```bash
npx playwright install chromium webkit
ADMIN_EMAIL=admin@e2e.test ADMIN_PASSWORD=a-long-test-password npm run e2e
```

Each run creates 8 accounts and performs about 14 logins. If you hit the API's per-IP limits, restart the API, which keeps the limits in memory.

Notable changes are recorded in the [changelog](CHANGELOG.md).
