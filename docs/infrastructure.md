# Infrastructure: where everything runs

Facts an agent needs to deploy, debug or change hosting. Secrets are listed by **name only**:
their values live in `.env.local` (root, gitignored) and in the Vercel project settings, never in git or docs.
Step-by-step deploys and known failures are in the [deploy runbook](how-to/deploy.md).

## Services

| Service | What for | Plan | Where it is managed |
| --- | --- | --- | --- |
| Vercel, project for `web/` | Web app | Hobby (free) | Vercel team of the owner, Root Directory `web` |
| Vercel, project `server` | API server | Hobby (free) | Same team, Root Directory `server`. Node 26.x in project settings, while `server/package.json` allows `>=22` and local machines run 22: test on the version you deploy |
| Firebase project `road-to-toiec-900` | Auth (anonymous + Google) and Firestore (`nam5`, US) | free, no billing account on the Google Cloud project | Firebase console |
| Hugging Face dataset `mhoang0000/toeic900-assets` | Lesson and exam media (audio, images) served to browsers | free | Hugging Face, written by `npm run push-assets` with `HF_TOKEN` |
| Upstash Redis (database `road-to-toiec-900`, free) | Content cache shared by all API instances, so reads of lessons, exams and vocabulary hit Firestore once, not once per instance | Free: 500K commands a month, 250 MB (checked 2026-12-19; Upstash may change it). Every plan's limits and what happens when they run out: [services-and-limits](services-and-limits.md) | Upstash console, REST URL and token |
| Google Gemini (`gemini-3.5-flash-lite`) | Word lookup in the API | free tier quota | Google AI Studio key `GEMINI_API_KEY` |
| Mắt Bão | Registrar **and DNS** of `meanhoang.io.vn` | paid by the owner | Mắt Bão DNS panel |
| GitHub `MasonTrinh/road-to-toiec-900` | Source; Vercel deploys from `main` | | GitHub |

Note the spelling: the domain and project use **toiec** (`road-to-toiec-900`), the repo folder uses toeic.

## Domains

| Hostname | Points to | Record |
| --- | --- | --- |
| `road-to-toiec-900.meanhoang.io.vn` | Web project | CNAME at Mắt Bão, value shown in Vercel → Domains |
| `api.road-to-toiec-900.meanhoang.io.vn` | API project (also `server-ruddy-rho-98.vercel.app`) | CNAME at Mắt Bão, value shown in Vercel → Domains |

The registry sends `meanhoang.io.vn` to the Mắt Bão name servers, so **DNS changes are made at Mắt Bão**.
The zone at Mắt Bão also holds NS records pointing at Cloudflare; they have no effect and the
Cloudflare account has no zone for this domain.

Domain names also appear in code: `APP_ORIGINS` default in `server/src/config.js`,
`extension/manifest.json` `host_permissions`, `extension/config.js` `APP_URL` and `API_URL`, and Firebase Auth
authorized domains. Change them together.

## Environment variables

| Name | Read by | Set in | Kind |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_SENDER_ID`, `_APP_ID` | web (browser) | `.env.local`, web project | public, built into the bundle |
| `NEXT_PUBLIC_API_URL` | web (browser) | `.env.local` (`http://localhost:8080`), web project (`https://api.road-to-toiec-900.meanhoang.io.vn`) | public; Vercel type **Config**, not Secret |
| `GEMINI_API_KEY` | API server | `.env.local`, server project | secret |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | API server (Firestore Admin) | `.env.local`, server project. The web project does not need any of them, nor `GEMINI_API_KEY` or `HF_TOKEN`; the server does not need the `NEXT_PUBLIC_*` variables or `HF_TOKEN`. On 2026-12-19 the web project still held `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `GEMINI_API_KEY` and `HF_TOKEN`, and the server project the `NEXT_PUBLIC_*` set and `HF_TOKEN`: remove the extra ones (a secret that nothing needs is a risk with no benefit) | secret (private key keeps line breaks as `\n`) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | API server (content cache); `push-content` and `push-exam` (clear the cache after publishing) | `.env.local`, server project | secret. Both empty = no shared cache, the API reads Firestore as before. See [Redis content cache](redis-content-cache.md) |
| `APP_ORIGINS` | API server, CORS for `/app/v1` | server project (optional, has a default) | public |
| `DEV_ZONE_PASSWORD` | web `/dev` zone (password to open the page) | web project | secret |
| `HF_TOKEN` | scripts (`push-assets`, media checks) | `.env.local` only | secret |
| `PORT` | API server locally | optional, default 8080 | public |

`NEXT_PUBLIC_*` values are copied into the JavaScript at **build time**: after changing one on Vercel,
redeploy the web project without the build cache. Locally, `.cache/firebase-admin.json`
(gitignored) is the service-account file the scripts and web routes use.

## Deploys

**Production deploys on a version tag, not on a merge.** Vercel's Git integration is off for both projects
(`"git": { "deploymentEnabled": false }` in `web/vercel.json` and `server/vercel.json`); the GitHub Actions workflow
`.github/workflows/deploy.yml` runs the tests and deploys the API, then the web, when a tag `v*` is pushed. Steps, the
secrets it needs and how to roll back: [deploy runbook](how-to/deploy.md). Because both projects ship in the same run,
a change that touches the API and the web together (a renamed route, for example) goes out in the right order.
To deploy without a code change (for example after changing a `NEXT_PUBLIC_*` variable), run the workflow again.
Firestore rules (`firestore.rules`), lesson content, media and one-off data commands are published by hand, not by a deploy: see [what deploys what](how-to/deploy.md#what-deploys-what-every-mechanism-there-is) and [publishing](how-to/publishing.md).

## Limits that shape the code

| Limit | Source | Effect in code |
| --- | --- | --- |
| Request and response body 4.5 MB | Vercel Functions | `REQUEST_LIMIT_BYTES` 4,500,000 for progress batch; the web splits batches; `GET /app/v1/exams` must stay under it |
| Free Gemini quota | Google | `LOOKUPS_PER_MINUTE` in `server/src/middleware/limitWordLookupsPerMinute.js` (not measured yet) |
| No paid Google Cloud | owner's decision | no Cloud Run, no Cloud Functions; [decision 0002](decisions/0002-host-api-on-vercel.md) |
