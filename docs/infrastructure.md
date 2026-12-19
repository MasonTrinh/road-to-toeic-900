# Infrastructure: where everything runs

Facts an agent needs to deploy, debug or change hosting. Secrets are listed by **name only**:
their values live in `.env.local` (root, gitignored) and in the Vercel project settings, never in git or docs.
Step-by-step deploys and known failures are in the [deploy runbook](how-to/deploy.md).

## Services

| Service | What for | Plan | Where it is managed |
| --- | --- | --- | --- |
| Vercel, project for `web/` | Web app | Hobby (free) | Vercel team of the owner, Root Directory `web` |
| Vercel, project `server` | API server | Hobby (free) | Same team, Root Directory `server` |
| Firebase project `road-to-toiec-900` | Auth (anonymous + Google) and Firestore (`nam5`, US) | free, no billing account on the Google Cloud project | Firebase console |
| Hugging Face dataset `mhoang0000/toeic900-assets` | Lesson and exam media (audio, images) served to browsers | free | Hugging Face, written by `npm run push-assets` with `HF_TOKEN` |
| Upstash Redis (database `road-to-toiec-900`, free) | Content cache shared by all API instances, so reads of lessons, exams and vocabulary hit Firestore once, not once per instance | Free: 500K commands a month, 256 MB (checked 2026-12-18; Upstash may change it) | Upstash console, REST URL and token |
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
`extension/manifest.json` `host_permissions`, `extension/config.js` `APP_URL`, and Firebase Auth
authorized domains. Change them together.

## Environment variables

| Name | Read by | Set in | Kind |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_SENDER_ID`, `_APP_ID` | web (browser) | `.env.local`, web project | public, built into the bundle |
| `NEXT_PUBLIC_API_URL` | web (browser) | `.env.local` (`http://localhost:8080`), web project (`https://api.road-to-toiec-900.meanhoang.io.vn`) | public; Vercel type **Config**, not Secret |
| `GEMINI_API_KEY` | API server | `.env.local`, server project | secret |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | API server (Firestore Admin) | `.env.local`, server project. The web project no longer needs the last two or `GEMINI_API_KEY`: remove them there if they are set | secret (private key keeps line breaks as `\n`) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | API server (content cache); `push-content` and `push-exam` (clear the cache after publishing) | `.env.local`, server project | secret. Both empty = no shared cache, the API reads Firestore as before. See [Redis content cache](redis-content-cache.md) |
| `APP_ORIGINS` | API server, CORS for `/app/v1` | server project (optional, has a default) | public |
| `ADMIN_API_KEY` | owner-only API routes (`PUT /app/v1/theme`): the API server checks it, the web `/dev` route sends it. The SAME value in both projects | `.env.local`, web project and server project | secret. Empty on the API = those routes closed. Never `NEXT_PUBLIC_` |
| `DEV_ZONE_PASSWORD` | web `/dev` zone (password to open the page) | web project | secret |
| `HF_TOKEN` | scripts (`push-assets`, media checks) | `.env.local` only | secret |
| `PORT` | API server locally | optional, default 8080 | public |

`NEXT_PUBLIC_*` values are copied into the JavaScript at **build time**: after changing one on Vercel,
redeploy the web project without the build cache. Locally, `.cache/firebase-admin.json`
(gitignored) is the service-account file the scripts and web routes use.

## Deploys

**A commit on `main` deploys; other branches never build** (`ignoreCommand` in `web/vercel.json` and
`server/vercel.json` checks `VERCEL_GIT_COMMIT_REF`). Work happens on a branch and reaches production by merging
its pull request; not merging is how a change is held back. Vercel also skips a project whose Root Directory did not
change in the commit ("Skipped - Not affected"): a merge that only touches `web/` builds the web, `docs/` builds nothing.
To deploy without a code change (for example after changing a `NEXT_PUBLIC_*` variable), use **Redeploy** in the dashboard.
Firestore rules (`firestore.rules`) and lesson content are published separately; see [publishing](publishing.md).

## Limits that shape the code

| Limit | Source | Effect in code |
| --- | --- | --- |
| Request and response body 4.5 MB | Vercel Functions | `REQUEST_LIMIT_BYTES` 4,500,000 for progress batch; the web splits batches; `GET /app/v1/exams` must stay under it |
| Free Gemini quota | Google | `LOOKUPS_PER_MINUTE` in `server/src/middleware/rateLimit.js` (not measured yet) |
| No paid Google Cloud | owner's decision | no Cloud Run, no Cloud Functions; [decision 0002](decisions/0002-host-api-on-vercel.md) |
