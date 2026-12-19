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
  server.js  buildApp.js  config.js  dependencies.js
  routes/public/ routes/app/   URL → controller, with the request schema
  controllers/                 read the request, call one service, build the answer (its fields and status)
  services/<area>/             one file per user action (saveWordForLearner.js, pullProgressChanges.js…)
  rules/                       pure functions and limits; re-exports packages/shared
  repositories/                the only code that touches Firestore; it reads and writes, nothing else
  integrations/                Firebase Admin, Gemini, pronunciation files
  middleware/                  allowWebAppOrigins, authenticateSignedInLearner, authenticateByExtensionKey, requireIdentifiedLearner, limitWordLookupsPerMinute, addContentCacheHeaders, errorHandler
  schemas/                     request shapes (Fastify refuses unknown fields with 400)
  utils/                       helpers that know nothing about the app
```

A layer imports only the layers below it: routes → controllers → services → repositories, rules, integrations.

What each layer decides (so a rule has one home):
- **repositories** run the read or write they are given: by id, by a field, a sorted list, a batch. They turn Firestore
  types (Timestamp, FieldValue) into plain values. They never decide which field to sort by, what "saved" or
  "deleted" means, how a page ends, or what the clock says: the caller passes those in.
- **services** decide the business: which query to ask for (top by score), what a tombstone is, how a sync pages
  through collections, which fields leave the server, when "now" is (`dependencies.now`). They check the request beyond its
  schema and throw `httpError` when it is refused; otherwise they return data (a value, a list, or a result with several
  fields such as a save outcome or a sync page), never an HTTP answer.
- **controllers** read the request, call one service and build the answer: the wrapper field (`{ rows }`, `{ event }`)
  and the status. Errors are not caught there: the error handler gives every one the `{ "error": … }` shape.
- **rules** are the pure parts of those decisions (patterns, shapes, `splitPatchIntoSetAndRemove`, `laterSyncMark`), runnable without Firestore.
[`server/test/architecture.test.js`](../server/test/architecture.test.js) enforces this.
Rules needed by both the web and the server live in [`packages/shared/`](../packages/shared/words.js).

[`dependencies.js`](../server/src/dependencies.js) gathers the outside world (repositories, token check, Gemini, the clock) as `request.server.dependencies`. Tests pass in-memory fakes
([`server/test/fakes.js`](../server/test/fakes.js)), so `npm run test:server` needs no network.

## Running it

1. Once: `npm ci --prefix server`.
2. `npm run dev:api` starts it on port 8080 (`PORT` changes it). Locally it reads the repo's `.env.local`,
   the same file as the web app.
3. Environment: `FIREBASE_PROJECT_ID` (or `NEXT_PUBLIC_FIREBASE_PROJECT_ID`), `GEMINI_API_KEY`, and
   `APP_ORIGINS` (web origins allowed by CORS). Admin credential: `FIREBASE_CLIENT_EMAIL` +
   `FIREBASE_PRIVATE_KEY`, else the machine's own identity (Google Cloud hosts).

## Hosting on Vercel

A second Vercel project on the same repository, Root Directory `server`. It builds on commits to `main`
that change `server/` (`server/vercel.json`). Vercel finds the entry point
`src/server.js` (it calls `listen()`); no build command. Do not add a file named `src/app.js` or
`src/index.js`: Vercel checks those names before `src/server.js`.

Environment variables of that project: `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`,
`GEMINI_API_KEY`, `APP_ORIGINS`. Vercel caps request and response bodies at 4.5 MB, so
`POST /app/v1/progress/batch` accepts at most 4,500,000 bytes and `GET /app/v1/exams` (all papers in one
answer) must stay below 4.5 MB; prefer `GET /app/v1/exams/{form}` as papers are added.

## Paged progress pull

`GET /app/v1/progress/changes` answers everything at once unless the caller sends `limit`.

- `limit` (integer 1 to 200): at most that many docs per call. The collections are walked in a fixed order
  (`vocabulary, words, answers, dictation, exams`), each by `syncedAt` then doc id, so a page may end inside
  a group of docs written at the same moment. The answer has `state`, `more`, and `page` (when `more`);
  `cursor` comes only with the last page.
- `page`: the `page` of the previous answer. It needs `limit` and cannot be sent with `since`.
- `since`: the `cursor` of a finished walk. The new cursor is opaque text with one mark per collection. The
  old `seconds.nanos` text is still accepted and means the same mark for every collection.
- Without `limit` the answer is the old one: all docs and one old-format cursor. An old web keeps working.
- The 200 comes from the 4.5 MB response cap of Vercel: the largest doc is a full 200-question exam attempt,
  about 16 KB (estimated from the code, not measured on real data), and 200 x 16 KB = 3.2 MB.
- Compatibility: the web sends `limit=200` and merges all pages before the sync engine sees them
  ([pullPages.js](../web/adapters/helpers/pullPages.js)). A server from before paging ignores `limit` and sends no
  `more`: the web then treats that one answer as everything. Deploy the server first or the web first, both work.

## Numbers without a measured basis

- `LOOKUPS_PER_MINUTE = 10` in [limitWordLookupsPerMinute.js](../server/src/middleware/limitWordLookupsPerMinute.js): replace with a share of the Gemini quota.
- `CONTENT_MAX_AGE_SECONDS = 60` in [contentRules.js](../server/src/rules/contentRules.js): browser cache and server memory for content.
- Rate-limit counts and the 60-second content cache live in one server instance's memory. Behind it, content also sits in Upstash Redis shared by every instance ([decision 0006](decisions/0006-redis-content-cache.md)).

## What is switched over

1. The web app reads and writes all data through `/app/v1` ([client.js](../web/adapters/client.js)).
   It keeps the `firebase` library for Google sign-in only; `npm run test:architecture` fails on any
   `firebase/firestore` import in `web/`. The web needs `NEXT_PUBLIC_API_URL`.
2. The extension calls `/public/v1/words/*` (set `API_URL` in its `config.js`), and the app's lookup and key
   screens call `/app/v1/words/lookup` and `/app/v1/keys`. The old Next routes `web/app/api/words/*` and
   `web/app/api/extension-key` are removed, so an extension installed before this change must be updated.
3. Not yet: `firestore.rules` still allow browser reads and writes. Next: close browser access there.

`npm run dev` starts both (web on 3000, API on 8080); `npm run dev:web` and `npm run dev:api` start one.
