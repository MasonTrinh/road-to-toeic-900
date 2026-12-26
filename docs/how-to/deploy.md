# How to deploy and check a deploy

Hosting facts (projects, domains, variables) are in [infrastructure](../infrastructure.md).

## Deploy

**A merge into `main` does not deploy.** Production changes only when a version tag is pushed. Merge as often as you like;
release when you want users to get it.

1. Run the checks: `npm test` and `npm run build` (the workflow runs them again and stops if they fail).
2. Merge the pull request into `main`.
3. When you want it live, tag the merged commit and push the tag. Use the next number: `v1.4.0` for a feature,
   `v1.4.1` for a fix.
   ```bash
   git checkout main && git pull
   git tag v1.4.0
   git push origin v1.4.0
   ```
4. Watch GitHub > Actions > **Deploy**. It runs the tests, deploys the API, checks `/healthz`, then deploys the web and
   checks the home page. The API goes first because the web calls it.
5. To retry, or to put an older version back: Actions > Deploy > **Run workflow** and choose the tag (or branch) as the ref.
6. Changed only an environment variable (a `NEXT_PUBLIC_*` one needs a rebuild)? Run the workflow again; or Vercel >
   the project > Deployments > current Production > Redeploy, without the build cache.

### One-time setup of the workflow (owner)

The workflow `.github/workflows/deploy.yml` needs four repository secrets (GitHub > Settings > Secrets and variables >
Actions > New repository secret):

| Secret | Value |
| --- | --- |
| `VERCEL_TOKEN` | a token made at vercel.com/account/tokens (scope: the team). Treat it like a password |
| `VERCEL_ORG_ID` | `team_3QlWSAdYVE5eJC0YcGJGbxil` (the team id; an identifier, not a secret) |
| `VERCEL_WEB_PROJECT_ID` | `prj_mPF47fcZkO4gpOpUvQHDWOsSuYhu` (project `road-to-toeic-900`) |
| `VERCEL_SERVER_PROJECT_ID` | `prj_hrFIS0nCXGosks52uUJHvxNRPQm8` (project `server`) |

Vercel's own Git integration is turned off (`"git": { "deploymentEnabled": false }` in `web/vercel.json` and
`server/vercel.json`), so until the secrets exist **nothing deploys**. First test: push a tag, or run the workflow by
hand, and read the log.

Before the first deploy that includes the content cache, add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
(from the Upstash database page, REST API) to the `server` Vercel project and to `.env.local`, then redeploy the server.
Without them the API still works and reads Firestore directly.

## What deploys what (every mechanism there is)

Audited on 2026-12-19 against the repository and the Vercel account. The only automation is the GitHub Actions
workflow **Deploy**, which runs on a version tag; nothing runs `npm test` on a pull request, so run it yourself first.

| What | How it ships | Trigger | Who |
| --- | --- | --- | --- |
| Web (`web/`) | Vercel project `road-to-toeic-900` (Root Directory `web`, Next.js). `prebuild` packs `extension/` into `web/public/extension/*.zip` | a pushed tag `v*` (workflow Deploy, job `web`) | GitHub Actions + `vercel deploy --prod` |
| API (`server/`) | Vercel project `server` (Root Directory `server`, Fastify) | a pushed tag `v*` (job `api`, before the web) | GitHub Actions + `vercel deploy --prod` |
| Merges and branches | build nothing: `"git": { "deploymentEnabled": false }` in `web/vercel.json` and `server/vercel.json` | | |
| Firestore rules (`firestore.rules`) | `npx firebase-tools deploy --only firestore:rules --project road-to-toiec-900` (`firebase.json` holds only this) | by hand, after `firebase login`; not run by any deploy | owner (not run in this audit) |
| Lessons, exams, vocabulary | `npm run push-content`, `push-exam` (they also clear the Redis cache) | by hand | owner, needs `.cache/firebase-admin.json` |
| Media (audio, images) | `npm run push-assets` to the Hugging Face dataset | by hand | owner, needs `HF_TOKEN` |
| One-off data fixes | `scripts/commands/<name>/`, each with a dry run first | by hand, after the web and API deploy | owner |
| Browser extension | `scripts/build-extension-zip.mjs`; installed from the zip on the site | by hand: rebuild and reload | owner |

**Do not add a second Vercel project for the same folder.** Running `vercel pull --yes` or `vercel deploy --yes` in a
folder that is not linked creates a new project named after the folder and connects it to the repository, and then
every push builds it too (this happened with a project called `web`). Link first: `vercel link --project <name>`, or
use the repository root, where `.vercel/project.json` points at the right project.

## Check a deploy

Run these against production after every deploy. They need no sign-in.

```bash
API=https://api.toopeak.meanhoang.io.vn
WEB=https://toopeak.meanhoang.io.vn
curl -s $API/healthz                                     # {"ok":true}
curl -s -o /dev/null -w '%{http_code}\n' $API/app/v1/days  # 200
curl -s -o /dev/null -w '%{http_code}\n' $API/app/v1/customers/x    # 401 without a token
curl -sI -H "Origin: $WEB" $API/app/v1/days | grep -i access-control-allow-origin
```

Then open the web in a browser and confirm: `/lessons` lists days, `/` shows the landing page, requests go to `api.toopeak…` (or the old API address, while `NEXT_PUBLIC_API_URL` still holds it),
and none go to `firestore.googleapis.com`. Signed-in checks (progress sync, `/customers/{uid}`, leaderboard write)
need a Google account in the browser.

## Known failures and their causes

| Symptom | Cause | Fix |
| --- | --- | --- |
| API build: `No entrypoint found which imports fastify` | Vercel looks for `app|index|server.js` (also under `src/`) that imports `fastify` | `server/src/server.js` creates the Fastify app itself; do not add `src/app.js` or `src/index.js` |
| API `FUNCTION_INVOCATION_FAILED`, log `ERR_MODULE_NOT_FOUND '@toopeak/shared'` | Vercel does not copy the workspace link into the function | Server imports `packages/shared` by relative path ([0004](../decisions/0004-server-imports-shared-by-relative-path.md)) |
| API hangs then fails at cold start | Vercel's launcher replaces `listen()` with a stub that never calls back; an awaited `listen()` blocks the module | `await app.ready()`, then `app.listen()` without `await` |
| API log `ERR_REQUIRE_ESM` from `jwks-rsa` / `jose` | `firebase-admin/auth` loads ESM-only `jose` through `require()`, refused on Vercel | Tokens are checked with `jose` directly ([0003](../decisions/0003-verify-firebase-tokens-with-jose.md)); do not import `firebase-admin/auth` in `server/` |
| Web shows no lessons, console `NEXT_PUBLIC_API_URL is not set` | Variable missing at build time, or saved as type Secret | Set it as type Config, redeploy without cache |
| Web deploy fails at "Deploying outputs…" with `exceeded_serverless_functions_per_deployment` ("No more than 12 Serverless Functions … Hobby plan") | A folder named `api/` at the web project root (`web/api/`): Vercel makes each `.js` in it a function. Next's own routes are grouped into about 4 functions and do not count one by one | Keep that folder out of `web/` ([0010](../decisions/0010-no-api-folder-in-the-web-root.md)). Read the real error with `vercel login`, then `vercel api /v13/deployments/<id>` (the field `errorMessage`); the build log alone does not show it |
| Word lookup 503 "high demand" | Gemini overloaded (external) | Retry; not a bug in the app |

To reproduce a Vercel-only failure locally, `vercel build` in the project folder and run the built
function in an empty folder; `node --no-experimental-require-module` imitates the `require()` limit.
