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
| Hugging Face dataset `mhoang0000/toeic900-assets` | Lesson and exam media (audio, images), the landing page samples (`landing/`) and the chicken voice (`mascot/voice/`), served to browsers | free | Hugging Face, written with `HF_TOKEN` by `npm run push-assets`, and by `npm run voice-chicken -- --upload` for the [chicken voice](how-to/publishing.md#angry-chicken-voice) |
| Upstash Redis (database `road-to-toiec-900`, free) | Content cache shared by all API instances, so reads of lessons, exams and vocabulary hit Firestore once, not once per instance. It also holds the active event, shared rooms (60 s), and the counters that limit the help chat and room writes | Free plan; limits and what happens when they run out: [services-and-limits](services-and-limits.md) | Upstash console, REST URL and token |
| Google Gemini (`gemini-3.5-flash-lite`) | Word lookup and help chat in the API | free tier quota | Google AI Studio key `GEMINI_API_KEY` |
| Mắt Bão | Registrar **and DNS** of `meanhoang.io.vn` | paid by the owner | Mắt Bão DNS panel |
| GitHub `MasonTrinh/toopeak` | Source; a version tag deploys ([runbook](how-to/deploy.md)) | | GitHub |

Note the names: the product, the GitHub repository and the npm packages are **toopeak** ([0023](decisions/0023-the-product-is-toopeak.md)). The Vercel project and the old addresses still use **toeic**. The Firebase project id and the Upstash database keep the older spelling **toiec** (`road-to-toiec-900`); a Firebase project id cannot be changed.

## Domains

| Hostname | Points to | Record |
| --- | --- | --- |
| `toopeak.meanhoang.io.vn` | Web project | CNAME at Mắt Bão, value shown in Vercel → Domains |
| `api.toopeak.meanhoang.io.vn` | API project (also `server-ruddy-rho-98.vercel.app`) | CNAME at Mắt Bão, value shown in Vercel → Domains |
| `road-to-toeic-900.meanhoang.io.vn` | Web project, the old address | Keep: guests' progress lives in this address's storage, and shared links point here |
| `api.road-to-toeic-900.meanhoang.io.vn` | API project, the old address | Keep: installed extensions call it, and the web until `NEXT_PUBLIC_API_URL` changes |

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
| `NEXT_PUBLIC_API_URL` | web (browser) | `.env.local` (`http://localhost:8080`), web project (`https://api.toopeak.meanhoang.io.vn`; the old address works too) | public; Vercel type **Config**, not Secret |
| `GEMINI_API_KEY` | API server; `voice-chicken` | `.env.local`, server project | secret |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | API server (Firestore Admin) | `.env.local`, server project. The web project does not need any of them, nor `GEMINI_API_KEY` or `HF_TOKEN`; the server does not need the `NEXT_PUBLIC_*` variables or `HF_TOKEN`. On 2026-12-19 the web project still held `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `GEMINI_API_KEY` and `HF_TOKEN`, and the server project the `NEXT_PUBLIC_*` set and `HF_TOKEN`: remove the extra ones (a secret that nothing needs is a risk with no benefit) | secret (private key keeps line breaks as `\n`) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | API server (cache and limit counters); `push-content` and `push-exam` (clear the cache after publishing) | `.env.local`, server project | secret. Both empty = no shared cache, the API reads Firestore as before, but the help chat and making or joining a room answer 503 because their limits cannot be counted. See [Redis content cache](redis-content-cache.md) |
| `APP_ORIGINS` | API server, CORS for `/app/v1` | server project (optional, has a default) | public |
| `DEV_ZONE_PASSWORD` | web `/dev` zone (password to open the page) | web project | secret |
| `HF_TOKEN` | scripts (`push-assets`, `voice-chicken`, media checks) | `.env.local` only | secret |
| `PORT` | API server locally | optional, default 8080 | public |

`NEXT_PUBLIC_*` values are copied into the JavaScript at **build time**: after changing one on Vercel,
redeploy the web project without the build cache. Locally, `.cache/firebase-admin.json`
(gitignored) is the service-account file the scripts use.

## Deploys

A version tag deploys, not a merge: [deploy runbook](how-to/deploy.md). Rules, content, media and data commands are
published by hand: [what deploys what](how-to/deploy.md#what-deploys-what-every-mechanism-there-is).
Limits that shape the code: [services and limits](services-and-limits.md).
