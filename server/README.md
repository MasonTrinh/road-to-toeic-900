# API server

A separate Node.js server (Fastify, plain JavaScript) in [`server/`](src/buildApp.js), hosted as its own Vercel project.
It is built so the web app, the browser extension and later apps share one API.
The web app gets all its data from it.

## Two groups of routes

| Group | Callers | Sign-in | Contract |
| --- | --- | --- | --- |
| `/public/v1` | Extension and other clients | API key in `X-Api-Key`. Word lookup also works without a key, limited per minute | [openapi.public.yaml](openapi.public.yaml). Stable: add fields, never change one; a breaking change ships as `/public/v2` |
| `/app/v1` | The web app only | Firebase ID token in `Authorization: Bearer`. Content, the board read and the rooms are open | [openapi.app.yaml](openapi.app.yaml). Changes together with the web |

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
  middleware/                  allowWebAppOrigins, authenticateSignedInLearner, identifyLearnerIfSignedIn, authenticateByApiKey, requireIdentifiedLearner, limitWordLookupsPerMinute, addContentCacheHeaders, errorHandler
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
[`server/test/architecture.test.js`](test/architecture.test.js) enforces this.
Rules needed by both the web and the server live in [`packages/shared/`](../packages/shared/words.js).

[`dependencies.js`](src/dependencies.js) gathers the outside world (repositories, token check, Gemini, the clock) as `request.server.dependencies`. Tests pass in-memory fakes
([`server/test/fakes.js`](test/fakes.js)), so `npm run test:server` needs no network.

## Running it

1. Once: `npm ci` at the repo root (one workspace).
2. `npm run dev:api` starts it on port 8080 (`PORT` changes it). Locally it reads the repo's `.env.local`,
   the same file as the web app.
3. Variables it reads ([config.js](src/config.js)) are listed in [infrastructure](../docs/infrastructure.md#environment-variables).
   Without `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` it uses the machine's own identity.

## Vercel constraints

The project has Root Directory `server` and deploys only through [the deploy runbook](../docs/how-to/deploy.md).
Vercel finds the entry point `src/server.js` (it calls `listen()`); there is no build command. Do not add `src/app.js`
or `src/index.js`: Vercel checks those names first. Request and response bodies are capped at 4.5 MB, so
`POST /app/v1/progress/batch` accepts at most 4,500,000 bytes. Vercel exempts streamed answers from the response cap.
`GET /app/v1/exams` (all papers in one answer) is 5,143,226 bytes and answered 200 on 2026-12-25, also without
compression; that it counts as streamed is our reading, not something Vercel confirms. Do not build on it: the web uses
`GET /app/v1/exam-summaries` for the list and `GET /app/v1/exams/{form}` for one paper. The old route stays only for
browser tabs opened before that change.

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

## Help chat (`POST /app/v1/chicken/questions`)

Signed-in learners only. Order: distress phrases ([distressRules.js](src/rules/distressRules.js), answered with a
prewritten message, even over a limit) → the learner's limit (`chat:minute:…` 10) → a greeting, thanks, "what can you
do" or gibberish is answered by [chatCodeReplyRules.js](src/rules/chatCodeReplyRules.js) (no AI call, no site count, no
save) → the site's limits (`chat:site-minute:…` 7, `chat:day:…`) → the last 3 exchanges of the chat sent, if it is the
learner's own ([readEarlierExchanges.js](src/services/chicken/readEarlierExchanges.js); a failed or slow read gives
none) → one Gemini call → [chickenRules.js](src/rules/chickenRules.js) turns it into the reply and its `suggestions`.
The limits are counted in Redis. Without Redis (`UPSTASH_*` empty or failing)
the chat answers 503, also on a developer machine. Nothing typed is logged.
Each exchange the AI answered, except a distress one, is saved in `chat/{chatId}` ([data model](../docs/data-model.md)); the history
routes are `GET /app/v1/chicken/chats`, `GET` and `DELETE /app/v1/chicken/chats/:id`. Before changing the prompt or
the model, run [chatRealAiCheck.js](test/chatRealAiCheck.js) with a `GEMINI_API_KEY`; it spends quota.

## Rooms (`/app/v1/rooms`)

A shared result and the friends who answered it ([data model](../docs/data-model.md)). Guests may call all three
routes; a token that is sent must be valid. A create or a join is counted in Redis, per caller (`room:minute:…` 50) and
per caller and day (`room:caller-day:…` 200) and for the site (`room:day:…` 2,000); without Redis they answer 503,
reading a room still works. A room is read from the shared cache (60 s, replaced on create and join). A join reads the room
first, so a missing or full room and a repeated send are not counted. Reads are not limited.
Code: [roomRoutes.js](src/routes/app/roomRoutes.js) ([roomSchema.js](src/schemas/roomSchema.js),
[identifyLearnerIfSignedIn.js](src/middleware/identifyLearnerIfSignedIn.js)) → [roomController.js](src/controllers/roomController.js)
→ [createRoom.js](src/services/room/createRoom.js), [joinRoom.js](src/services/room/joinRoom.js),
[getRoom.js](src/services/room/getRoom.js), [recordRoomWriteWithinLimits.js](src/services/room/recordRoomWriteWithinLimits.js)
→ [roomRules.js](src/rules/roomRules.js), [roomRepository.js](src/repositories/roomRepository.js).

## Numbers without a measured basis

The chat's 7 calls a minute does have one: the free tier allows 15 requests a minute per project and model (429 body,
2026-12-24), shared with word lookup.

- `CHAT_QUESTIONS_PER_DAY = 200` in [chickenRules.js](src/rules/chickenRules.js): the site's chat questions per UTC day; replace with a share of the Gemini daily quota.
- `ROOM_PLAYERS_MAX = 50` in [shareRoom.js](../packages/shared/shareRoom.js) ; `ROOM_WRITES_PER_CALLER_MINUTE = 50` and `ROOM_WRITES_PER_CALLER_DAY = 200` in [roomRules.js](src/rules/roomRules.js).
- `LOOKUPS_PER_MINUTE = 10` in [limitWordLookupsPerMinute.js](src/middleware/limitWordLookupsPerMinute.js): replace with a share of the Gemini quota.
- `CONTENT_MAX_AGE_SECONDS = 60` in [contentRules.js](src/rules/contentRules.js): browser cache and server memory for content.
- Rate-limit counts and the 60-second content cache live in one server instance's memory. Behind it, content also sits in Upstash Redis shared by every instance ([decision 0006](../docs/decisions/0006-redis-content-cache.md)).

`npm run dev` starts both (web on 3000, API on 8080); `npm run dev:web` and `npm run dev:api` start one.
