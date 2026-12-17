# API server

A separate Node.js server (Fastify, plain JavaScript) in [`server/`](../server/src/buildApp.js), hosted as its own Vercel project.
It is built so the web app, the browser extension and later apps share one API.
The web app gets all its data from it: see [What is switched over](#what-is-switched-over).

## Two groups of routes

| Group | Callers | Sign-in | Contract |
| --- | --- | --- | --- |
| `/public/v1` | Extension and other clients | Personal key in `X-Extension-Key`. Word lookup also works without a key, limited per minute | [openapi.public.yaml](../server/openapi.public.yaml). Stable: add fields, never change one; a breaking change ships as `/public/v2` |
| `/app/v1` | The web app only | Firebase ID token in `Authorization: Bearer`. Content and the board read are open | [openapi.app.yaml](../server/openapi.app.yaml). Changes together with the web |

Both groups call the same services. `npm run test:server` fails when a served route is missing
from the contracts, or a contract path is not served.

## Layout and layer rules

```
server/src/
  server.js  buildApp.js  config.js  deps.js
  routes/public/ routes/app/   URL → controller, with the request schema
  controllers/                 read the request, call one service, answer
  services/<area>/             one file per user action (saveWord.js, pullChanges.js…)
  rules/                       pure functions and limits; re-exports packages/shared
  repositories/                the only code that touches Firestore
  integrations/                Firebase Admin, Gemini, pronunciation files
  middleware/                  cors, authUser, authKey, requireCaller, rateLimit, cacheHeaders, errorHandler
  schemas/                     request shapes (Fastify refuses unknown fields with 400)
  utils/                       helpers that know nothing about the app
```

A layer imports only the layers below it: routes → controllers → services → repositories, rules, integrations.
[`server/test/architecture.test.js`](../server/test/architecture.test.js) enforces this.
Rules needed by both the web and the server live in [`packages/shared/`](../packages/shared/words.js).

`deps.js` gathers the outside world (repositories, token check, Gemini). Tests pass in-memory fakes
([`server/test/fakes.js`](../server/test/fakes.js)), so `npm run test:server` needs no network.

## Running it

1. Once: `npm ci --prefix server`.
2. `npm run dev:api` starts it on port 8080 (`PORT` changes it). Locally it reads the repo's `.env.local`,
   the same file as the web app.
3. Environment: `FIREBASE_PROJECT_ID` (or `NEXT_PUBLIC_FIREBASE_PROJECT_ID`), `GEMINI_API_KEY`, and
   `APP_ORIGINS` (web origins allowed by CORS). Admin credential: `FIREBASE_CLIENT_EMAIL` +
   `FIREBASE_PRIVATE_KEY`, else the machine's own identity (Google Cloud hosts).

## Hosting on Vercel

A second Vercel project on the same repository, Root Directory `server`. It builds only when the last
commit message of a push contains `[deploy]` or `[deploy server]` (`server/vercel.json`). Vercel finds the entry point
`src/server.js` (it calls `listen()`); no build command. Do not add a file named `src/app.js` or
`src/index.js`: Vercel checks those names before `src/server.js`.

Environment variables of that project: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`,
`GEMINI_API_KEY`, `APP_ORIGINS`. Vercel caps request and response bodies at 4.5 MB, so
`POST /app/v1/progress/batch` accepts at most 4,500,000 bytes and `GET /app/v1/exams` (all papers in one
answer) must stay below 4.5 MB; prefer `GET /app/v1/exams/{form}` as papers are added.

## Numbers without a measured basis

- `LOOKUPS_PER_MINUTE = 10` in [rateLimit.js](../server/src/middleware/rateLimit.js): replace with a share of the Gemini quota.
- `CONTENT_MAX_AGE_SECONDS = 60` in [content.rules.js](../server/src/rules/content.rules.js): browser cache and server memory for content.
- Rate-limit counts and the content cache live in one server instance's memory.

## What is switched over

1. The web app reads and writes all data through `/app/v1` ([apiClient.js](../web/services/apiClient.js)).
   It keeps the `firebase` library for Google sign-in only; `npm run test:architecture` fails on any
   `firebase/firestore` import in `web/`. The web needs `NEXT_PUBLIC_API_URL`.
2. Not yet: the extension still calls the Next routes `web/app/api/words/*` and `web/app/api/extension-key`,
   and `firestore.rules` still allow browser reads and writes. Next: point the extension at `/public/v1`,
   then close browser access in `firestore.rules`, then remove the old Next routes.

`npm run dev` starts both (web on 3000, API on 8080); `npm run dev:web` and `npm run dev:api` start one.
