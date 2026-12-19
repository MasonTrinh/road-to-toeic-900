# How to deploy and check a deploy

Hosting facts (projects, domains, variables) are in [infrastructure](../infrastructure.md).

## Deploy

1. Run the checks for what changed: `npm test`, plus `npm run build` for web changes and
   `npm run test:server` for API changes.
2. Commit on a branch, push it and open a pull request. Branches never build.
3. Merge the pull request into `main`: each Vercel project whose folder changed builds and goes to production.
4. Changed a `NEXT_PUBLIC_*` variable only? Vercel → web project → Deployments → current Production →
   Redeploy, without the build cache. An empty commit is skipped ("Not affected").

Before the first deploy that includes the content cache, add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
(from the Upstash database page, REST API) to the `server` Vercel project and to `.env.local`, then redeploy the server.
Without them the API still works and reads Firestore directly.

## What deploys what (every mechanism there is)

Audited on 2026-12-19 against the repository and the Vercel account. There is **no GitHub Actions workflow and no CI**:
nothing runs `npm test` before a merge, so run it yourself first (step 1 above).

| What | How it ships | Trigger | Who |
| --- | --- | --- | --- |
| Web (`web/`) | Vercel project `road-to-toiec-900` (Root Directory `web`, Next.js). `prebuild` packs `extension/` into `web/public/extension/*.zip` | merge into `main` that changes `web/` or what it imports | Vercel Git integration |
| API (`server/`) | Vercel project `server` (Root Directory `server`, Fastify) | merge into `main` that changes `server/` or `packages/shared` | Vercel Git integration |
| Other branches | never build: `ignoreCommand` in `web/vercel.json` and `server/vercel.json` cancels them. A "Canceled" preview on a branch is normal | | |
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
API=https://api.road-to-toiec-900.meanhoang.io.vn
WEB=https://road-to-toiec-900.meanhoang.io.vn
curl -s $API/healthz                                     # {"ok":true}
curl -s -o /dev/null -w '%{http_code}\n' $API/app/v1/days  # 200
curl -s -o /dev/null -w '%{http_code}\n' $API/app/v1/me    # 401 without a token
curl -sI -H "Origin: $WEB" $API/app/v1/days | grep -i access-control-allow-origin
```

Then open the web in a browser and confirm: the home page lists days, requests go to `api.road-to-toiec-900…`,
and none go to `firestore.googleapis.com`. Signed-in checks (progress sync, `/me`, leaderboard write)
need a Google account in the browser.

## Known failures and their causes

| Symptom | Cause | Fix |
| --- | --- | --- |
| API build: `No entrypoint found which imports fastify` | Vercel looks for `app|index|server.js` (also under `src/`) that imports `fastify` | `server/src/server.js` creates the Fastify app itself; do not add `src/app.js` or `src/index.js` |
| API `FUNCTION_INVOCATION_FAILED`, log `ERR_MODULE_NOT_FOUND '@road-to-toeic/shared'` | Vercel does not copy the workspace link into the function | Server imports `packages/shared` by relative path ([0004](../decisions/0004-server-imports-shared-by-relative-path.md)) |
| API hangs then fails at cold start | Vercel's launcher replaces `listen()` with a stub that never calls back; an awaited `listen()` blocks the module | `await app.ready()`, then `app.listen()` without `await` |
| API log `ERR_REQUIRE_ESM` from `jwks-rsa` / `jose` | `firebase-admin/auth` loads ESM-only `jose` through `require()`, refused on Vercel | Tokens are checked with `jose` directly ([0003](../decisions/0003-verify-firebase-tokens-with-jose.md)); do not import `firebase-admin/auth` in `server/` |
| Web shows no lessons, console `NEXT_PUBLIC_API_URL is not set` | Variable missing at build time, or saved as type Secret | Set it as type Config, redeploy without cache |
| Web deploy fails at "Deploying outputs…" with `exceeded_serverless_functions_per_deployment` ("No more than 12 Serverless Functions … Hobby plan") | A folder named `api/` at the web project root (`web/api/`): Vercel makes each `.js` in it a function. Next's own routes are grouped into about 4 functions and do not count one by one | Keep that folder out of `web/` ([0010](../decisions/0010-no-api-folder-in-the-web-root.md)). Read the real error with `vercel login`, then `vercel api /v13/deployments/<id>` (the field `errorMessage`); the build log alone does not show it |
| Word lookup 503 "high demand" | Gemini overloaded (external) | Retry; not a bug in the app |

To reproduce a Vercel-only failure locally, `vercel build` in the project folder and run the built
function in an empty folder; `node --no-experimental-require-module` imitates the `require()` limit.
