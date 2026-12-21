# Progress and sync

Keeps what a learner has done (word status, stars, saved words, answers, dictation, exam attempts).
It works offline in the browser and follows a Google account across devices.

## What the learner sees

- No screen of its own. One store feeds the lesson screens under `/day/<slug>`, `/vocabulary`, `/vocabulary/cards`, `/exam` and the leaderboard.
- A guest keeps progress in this browser only. The [account menu](../../web/features/auth/AccountMenu.js) says so and offers Google sign-in.
- A signed-in learner's vocabulary book and saved cards show a loading skeleton until the first sync succeeds.

## How it works

[ProgressProvider](../../web/features/progress/ProgressProvider.js) holds one flat store for the whole app. Screens call `useProgress()`.
The store has one bucket per kind (`vocab`, `star`, `word`, `listen`, `dictation`, `exams`), all keyed by item ID, plus `at` (edit time per entry).
Stored document shapes and collections: [data model](../data-model.md#2-progress-per-learner-keyed-by-item).

**Flow 1: a signed-in learner marks word `d1-v01` as known**

1. A screen calls `setVocab('d1-v01', 'known')` from [progressActions](../../web/features/progress/progressActions.js).
2. `update()` calls `setEntry` in [engine.js](../../web/features/progress/engine.js), which sets the value and `at['vocab/d1-v01']`.
3. The store goes to React state and `localStorage` at once ([localStore.js](../../web/features/progress/localStore.js)). The key is marked dirty.
4. After `FLUSH_DELAY` with no new edit, `flush` calls `pushProgress` in [the adapter](../../web/adapters/resources/progress.js).
5. `docsFor` ([shape.js](../../packages/shared/progress/shape.js)) turns dirty keys into documents. `vocab` and `star` of one word share one document.
6. [splitBatches](../../web/adapters/helpers/splitBatches.js) cuts them into requests for `POST /app/v1/progress/batch`.
7. [Route](../../server/src/routes/app/progressRoutes.js) → [controller](../../server/src/controllers/progressController.js) → [pushProgressChanges](../../server/src/services/progress/pushProgressChanges.js) drops any client `syncedAt`.
8. [progressRepository](../../server/src/repositories/progressRepository.js) writes `progress/{uid}/vocabulary/d1-v01` with `merge: true` and server time in `syncedAt`.

**Flow 2: a second device opens the app**

1. The provider loads the local store, then calls `sync`.
2. With no cursor for this account it pulls everything. Otherwise it pulls what has `syncedAt` after the cursor.
3. [pullPages](../../web/adapters/helpers/pullPages.js) follows `GET /app/v1/progress/changes` page by page and merges all pages first.
4. [pullProgressChanges](../../server/src/services/progress/pullProgressChanges.js) walks the collections in `COLLECTIONS` order, each ordered by (`syncedAt`, document ID). `stateFromDocs` rebuilds the flat shape.
5. The engine merges pulled into local with `mergeDay`, then pushes only what `planPush` says the cloud lacks or has older.
6. The provider merges the result with the store as it is now, so edits made during the sync survive.

**Flow 3: guest to signed in**

1. A guest is an anonymous Firebase user. Edits go to `localStorage` and nothing is marked dirty.
2. Sign-in [links the anonymous account or switches](../../web/features/auth/authService.js) to the existing one, then refreshes the ID token.
3. `claimLocalStore` records the new owner. A guest store has no owner, so it is kept.
4. The first sync for that account considers every local key, so guest progress moves into the account.

Sign-in itself: [accounts](accounts.md).

## Rules

**Merge** ([merge.js](../../packages/shared/progress/merge.js))

- Merge is per entry, never whole store. An entry on one side only is kept.
- On both sides, the later `at` wins. Old data without a per-entry stamp uses the store's `updatedAt`.
- Equal times: the JSON texts are compared, so `merge(a, b)` equals `merge(b, a)`.
- `listen`: `correct` stays true once true and `tries` takes the max. This applies only when two copies are merged.
  [PracticeSet](../../web/features/questions/PracticeSet.js) also never overwrites a solved answer.
- `star` is not sticky, so unstarring travels. Exam attempts have unique IDs, so merging them is a union.
- Removal writes a tombstone, never deletes a key: `status: null`, `star: false`, or a saved word with `deleted: true`.

**Timing and limits**

| Constant | Value | Meaning |
|---|---|---|
| `FLUSH_DELAY` | 1,200 ms | Debounce before writing dirty entries |
| `RESYNC_AFTER` | 5 min | A tab that becomes visible later than this syncs again |
| `MAX_WRITES` / `MAX_WRITES_PER_REQUEST` | 400 | Documents per batch request (also the Firestore batch chunk) |
| `MAX_BYTES` | 4,000,000 | Web-side request size. The route accepts `REQUEST_LIMIT_BYTES` 4,500,000 |
| `PULL_PAGE_LIMIT` / `PAGE_LIMIT_MAX` | 200 | Documents per pulled page |
| `ITEM_ID_PATTERN` | 1-300 characters, no `/` | Accepted document ID |

**Writing and retrying**

- Pending writes are also sent when the tab is hidden and when the browser goes `online`.
- A failed write keeps the entries dirty. Dirty keys and the cursor are saved in `localStorage`, so they survive a reload.
- A failed pull stops the sync before any write and keeps the old cursor. One failed page fails the whole pull.
- A failed push after a good pull still advances the cursor. The keys stay dirty.
- A full or blocked `localStorage` is logged. Progress stays in memory.

**Cursors and paging** ([progressRules.js](../../server/src/rules/progressRules.js))

- `updatedAt` / `at` is device time and decides merges. `syncedAt` is server time and decides what to pull.
- A cursor holds one mark per collection, as `seconds.nanoseconds` text inside a base64url token.
- `page` needs `limit` and cannot be sent with `since`. A bad cursor or page token is a 400.
- A request without `limit` (old clients) gets everything and a single-mark cursor. New clients accept that cursor too.

**Who can sync**

- The API accepts only a Google-signed-in learner ([middleware](../../server/src/middleware/authenticateSignedInLearner.js)).
  It writes under the caller's own UID with the Admin SDK.
- [firestore.rules](../../firestore.rules) still allows the owner direct browser access to `progress/{uid}`, though the web app no longer uses it
  ([decision 0005](../decisions/0005-web-has-no-firestore-access.md)).

**Switching users**

- A local store owned by another UID is cleared before the new account takes over. Anonymous users never claim it.
- Sign-out clears the local store first, then signs out, so the next guest starts empty.

The word lookup API also writes `progress/{uid}/words` ([word lookup](word-lookup.md)). The score reads progress on the server ([leaderboard](leaderboard.md)).

## Trade-offs

| Choice | Why | Cost | Alternative |
|---|---|---|---|
| Render from `localStorage`, sync in the background | Works offline and survives a new device (comment in `ProgressProvider.js`) | Two copies to reconcile | Read from the server on each screen |
| One provider for the whole app | Sync runs once, not once per lesson row (same comment) | Every screen shares one large state | State per screen |
| One document per item, no lesson in the key | Moving an item to another lesson keeps progress (`shape.js`); queries work across lessons (commit 686d465) | Many small reads and writes | One document per lesson (the old layout) |
| Guests stay local | Each browser gets a new anonymous UID, so those documents were never read again (commit 3b7f189) | Guest progress is lost with browser data | Write guest progress to Firestore |
| Browser goes through the API | One set of rules, smaller bundle ([decision 0005](../decisions/0005-web-has-no-firestore-access.md)) | A server hop; Firestore is in the US ([decision 0002](../decisions/0002-host-api-on-vercel.md)) | Browser SDK |
| Paged pull with a (`syncedAt`, ID) bound | A batch sharing one `syncedAt` is not split wrongly (commit 2872cf5); a page stays under the 4.5 MB response cap (`progressRules.js`) | More requests, page tokens | One full answer |
| Progress is not cached | It changes with every answer and already pulls only what is new ([decision 0006](../decisions/0006-redis-content-cache.md)) | Every sync hits Firestore | Redis cache |
| The server does not compare edit times on write | Not recorded (inferred: the web merges before it pushes) | A blind write can replace a newer value | Transaction that compares `at` |

## Limits and known gaps

- The server merges fields into the document and ignores `updatedAt`: the last write to arrive wins.
- Device clocks decide merges. A device with a wrong clock can win or lose unfairly.
- A paged pull skips documents with no `syncedAt`, and the web always pages.
- Sign-out does not flush first. Edits not yet uploaded are lost.
- Looks like: an entry edited again while its write is in flight is never re-sent. `addedSince` in `ProgressProvider.js` keeps only keys
  that were not dirty before, and `flush` then clears the key.
- Looks like: the `online` and tab-hidden writes push without pulling. After a long offline period, old edits can replace newer ones from another device.
- Looks like: if the first sync fails, `synced` stays false. The vocabulary book and saved cards keep the skeleton. `online` only flushes, and
  a new sync needs a tab return after 5 minutes (the timer starts at the failed attempt), a reload or a user change.
- Looks like: edits made after a session expires (anonymous again, same owner) are not marked dirty. The same account's next
  incremental sync pushes only dirty keys, so they stay local. A different account clears them.
- Looks like: a fresh sync can merge `correct: true` from an older local answer under the newer cloud stamp. `planPush` compares stamps only,
  so the cloud keeps `correct: false`.

## Where to change what

| To change X | Files | Check to run |
|---|---|---|
| Which copy wins, tombstones, sticky fields | `packages/shared/progress/merge.js` | `npm run test:merge` |
| Stored fields or a new collection | `packages/shared/progress/shape.js`, `server/src/repositories/progressRepository.js`, `firestore.rules`, [data model](../data-model.md) | `npm run test:progress-shape`, `npm run test:server` |
| When to pull, push or retry | `web/features/progress/engine.js`, `ProgressProvider.js` | `npm run test:progress-engine` |
| Batch and page limits | `web/adapters/resources/progress.js`, `web/adapters/helpers/`, `server/src/rules/progressRules.js` | `npm run test:server`, `npm run test:progress-engine` |
| API request or answer | `server/src/routes/app/progressRoutes.js`, `server/src/schemas/progressSchema.js`, `server/openapi.app.yaml` | `npm run test:server` |
| A new thing screens can record | `web/features/progress/progressActions.js` | `npm test` |
| Local storage, user switch, sign-out | `web/features/progress/localStore.js`, `web/features/auth/AuthProvider.js` | `npm run build` |

No test covers `ProgressProvider.js` or `localStore.js` directly: check user switch and in-flight edits by hand.
