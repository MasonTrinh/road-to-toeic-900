# 0010. No `api/` folder in the web root; the API calls live in `web/adapters`

**Status:** Accepted (2026-12-19)

## Context

The web app is a Vercel project whose root directory is `web/`. Vercel has an older convention that predates Next.js:
every `.js` file in a top-level `api/` folder of a project becomes its own Serverless Function. It does this next to
the framework's own build, whatever the framework is.

Commit `2ed6ed5` renamed `web/services/` to `web/api/` (16 files: the one fetch door, error kinds, hooks, one file per
kind of data). Vercel counted its 15 `.js` files as 15 functions. The Hobby plan allows 12 per deployment, so the first
deploy of `main` after the merge failed at "Deploying outputs…" with `exceeded_serverless_functions_per_deployment`.
The build log did not show the reason; it was read from the deployment record (`errorMessage`).

Next's own routes did not matter: Vercel grouped the 24 routes of the app into 4 functions. Checked by deploying
previews of older commits: `389b15e` passed, `2ed6ed5` failed, and a copy of `main` before the merge passed.

## Options

1. Pay for the Pro plan. Costs money to fix a naming problem.
2. Keep `web/api` and exclude it with Vercel settings. There is no setting that stops the `api/` convention without also
   hiding the sources Next needs to build.
3. Rename the folder. Free, and the name can say what the folder does.

## Decision

Rename it to **`web/adapters`**: it adapts the API server's routes, JSON and HTTP errors into functions, hooks and error
kinds that screens use. No top-level `api/` (or `pages/`) folder in `web/`; `npm run test:architecture` fails if one has files.

## Consequences

- Imports are `@/adapters/...` instead of `@/api/...` (done with `npm run move`, so docs and imports moved together).
- The API server is a separate Vercel project and is not affected; its folders are not under a web root.
- Anyone who reads "api" in the old decision 0008 and old docs should read `web/adapters`.
