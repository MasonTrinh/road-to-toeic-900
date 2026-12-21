# Code rules: where things go, and which check enforces it

Short on purpose. Each rule exists because the opposite was written once and had to be undone. A rule marked
**check** fails `npm test`; the others are for you and the reviewer (`/arch-review`).

## Web (`web/`)

| Rule | Why | Enforced by |
| --- | --- | --- |
| `shared/` knows no feature except `language`. If it reads learner state, the running event, or a TOEIC data shape, it is a feature. | `EventProvider` and `englishLabels` sat in `shared/lib` and had to move out. | **check** `test:architecture` |
| Only `features/auth` imports `firebase/*`; nobody imports `firebase/firestore`; `web/adapters` imports nothing from `features` (except the sign-in client). | The browser reads data through the API only ([0005](decisions/0005-web-has-no-firestore-access.md)). | **check** |
| Never create a top-level `web/api/` folder (or `web/pages/`): Vercel makes each file in `api/` a Serverless Function and the Hobby plan allows 12 per deployment. Calls to the API server live in `web/adapters/`. | `web/api` with 15 files made the web deploy fail ([0010](decisions/0010-no-api-folder-in-the-web-root.md)). | **check** `test:architecture` |
| Browser storage goes through `shared/lib/storage/browserStorage.js`, and every key is listed in `storageKeys.js`. | Six files each had their own try/catch around `localStorage`. | **check** |
| A feature with about eight files or more is split: `components/` (its UI), `state/` (hooks, providers, loaders), `rules/` (pure, no React, runnable by the Node checks). The main screen stays at the feature root. | One flat folder of 15 files hid what each file was for. | review |
| A file does one job. A provider holds state and wiring; the pieces it needs (a clock, a sync schedule, a reducer of actions) are their own hook or file. No file over 400 lines, no line over 220 characters. | `CustomerProvider`, `ProgressProvider`, `ExamScreen` and `SettingsDialog` each mixed 3 to 5 jobs. | **check** (size) + review |
| In a file, the main function comes first and its helpers below it. | The reader meets the point of the file before its details. | review |
| Format with `npm run format -- <files>` before you commit (Prettier, `.prettierrc.json`). | Whole screens had been written with many statements per line. | **check** (line length) |
| UI text is translated through `t()` and `web/features/language/locale/*.json`. A string that exists in one language only (`tips`, `labelVi`) is not added to shared constants: add it together with its translations, or leave it out. Fields nothing reads are deleted, not kept "for later". | Seven unread Vietnamese-only fields had to be removed. | review |
| `'use client'` only where a hook, a browser API or an event handler needs it. | Pure files stay renderable on the server. | review |
| After moving a file, fix the paths written in comments too. | Imports break loudly; comments rot silently. | **check** (a path in a comment must exist) |

Move files with `npm run move -- moves.json --apply`: it rewrites imports and Markdown links for you (see the top of
`scripts/move-files.mjs`). Move first, commit, then edit.

## API server (`server/src/`)

Each layer decides one kind of thing, so a rule has one home ([../server/README.md](../server/README.md)):

| Layer | Decides | Never |
| --- | --- | --- |
| `routes`, `controllers` | the URL, reading the request, calling one service, building the answer (wrapper field, status) | business rules, checks that refuse a request (a service throws `httpError`) |
| `services` | the business: which query (top by score), what a tombstone is, how a sync pages, which fields leave the server, what time it is (`dependencies.now`); they return data or throw `httpError` | touching Firestore or Redis directly, building the HTTP answer |
| `repositories` | nothing: they run the read or write they are given, and turn Firestore types into plain values | choosing a field to sort by, what "saved" or "deleted" means, how a page ends, `new Date()` (**check**) |
| `rules` | the pure part of those decisions (patterns, shapes, `splitPatchIntoSetAndRemove`, `laterSyncMark`) | I/O |

- A repository function is a *storage operation* (`readSavedWordDocument`, `listDayDocuments`, `mergeCustomerFields`),
  not a *use case* (`topScores`, `markDeleted`, `scoreInputs`). If its name sounds like the product, the rule is in the wrong layer.
- **API groups.** `/public/v1` is only for the browser extension (caller proved by `X-Api-Key`). Everything the web
  app calls is `/app/v1`, including data that needs no sign-in (content, theme, ranking). Name routes after the
  data (`/customers/top`), not after a screen.
- A route that changes shared data needs a decision about who may call it. If it ships open, say so in the route file,
  the contract and an ADR, as `PUT /app/v1/theme` does ([0009](decisions/0009-theme-served-by-the-api.md)).
- File names are camelCase, the area in the singular, the layer as a suffix where the folder groups areas:
  `contentController.js`, `wordRepository.js`, `apiKeyRules.js`, `routes/app/wordRoutes.js`; a service is named after its
  action (`services/word/saveWordForLearner.js`); a test is `<name>.test.js`. Three styles (`content.controller.js`,
  `getDayBundle.js`, `customer-score.test.js`) sat side by side before. **check** `server/test/architecture.test.js`.
- **Names answer why, what and how** ([Clean Code, ch. 2 "Meaningful Names"](https://github.com/farbod-s/clean-code)):
  a reader should not need the comment or the body. Long names are fine; abbreviations are not.
  - Controller handlers: `handle` + action + data, read where Fastify calls them: `handleSaveWord`,
    `handlePullProgressChanges` (not `save`, `changes`).
  - Services: verb + data + for whom: `saveWordForLearner`, `getLeaderboardRows`, `isWordSavedByLearner`.
  - Repository methods: storage verb + document: `readSavedWordDocument`, `mergeCustomerFields`,
    `listDocumentIdsWhereFieldEquals` (not `get`, `save`).
  - Variables: whole words: `dependencies` (not `deps`), `learnerId` (not `uid`), `snapshot` (not `d`).
    `uid` stays only where it is stored data or part of the API answer (`customer/{uid}`, leaderboard rows).
  - A controller assigns what it reads from the request to named variables, then calls the service with them.
- **Clean Code in the server** (the rest of the book, not only names):
  - No magic numbers or strings: a limit, timeout or stored name gets a named constant where it is decided
    (`rules/*` for limits, `FIRESTORE_COLLECTION` in `repositories/firestore.js` for stored names,
    `CALLER_KIND` in `rules/callerRules.js`). A number with no measured basis says `PROVISIONAL` next to it.
  - A function does one thing at one level: when it needs `// Step 1`, `// Step 2` comments, each step becomes a
    function named after it (`saveWordForLearner` → `checkedSaveWordRequest`, `alreadySavedAnswer`).
  - A name that sounds like a question does not change anything (`isWordSavedByLearner`); a function that both
    checks and records says so (`recordLookupIfAllowed`).
  - `npm run test:clean-code` (in `npm test`) checks the lines a branch adds, in `web/`, `server/`, `packages/`,
    `extension/` and `scripts/`: a function without JSDoc, a magic number, a banned short name, an empty catch, a
    `// Step N` comment, an exported arrow, a machine path. A real exception carries `// clean-code-ok: <reason>`,
    which the reviewer reads. The rest of these rules is the reviewer's checklist (`.claude/ship-profile.md` §11).
  - Every function, method and helper arrow has a JSDoc block (owner's rule, 2026-12-19): first line what it is
    for, then `@param {type} name - format` for each input (with an example value where the format is not
    obvious: `"day-3"`, `"seconds.nanoseconds"`) and `@returns {type}` with what comes back, including the
    error it throws. **check** `server/test/architecture.test.js`.
  - Other comments say why, warn, or mark `PROVISIONAL`/`TODO`; a comment that repeats the code is deleted.
  - Errors: throw `httpError` where the problem is found; catch only where the code can recover (an expired token
    is a sign-out, a missing pronunciation file or a Redis failure is a miss). No empty `catch` that hides a failure.
  - No null to check for when a do-nothing object works: without Redis the cache is `NO_SHARED_CACHE`, which holds
    nothing, instead of `null` and a `?.` in every caller.
- Server code passes ESLint ([server/eslint.config.mjs](../server/eslint.config.mjs)) and Prettier: exported functions are
  `export async function name(…) { … }`, never a one-line arrow constant. `npm run lint:server` runs both;
  `npm run test:server` fails on either. **check**
- Tests use in-memory fakes of the repositories. A fake must only store and return data; if it copies an algorithm, the
  test checks the fake, not the code.

## Before you say it is done

1. `npm test` (includes the `server/` tests) and `npm run build`. They run on Windows. A new git worktree has no
   `node_modules`: run `npm ci` first.
2. For a branch about to merge: `git fetch origin main`, then `git merge-tree --write-tree HEAD origin/main` must print a
   tree id (no conflicts), and the PR on GitHub must say mergeable.
3. If you renamed an API path or changed a response, the web and the API deploy separately: say which order, and what
   an old web build sees meanwhile.
4. Say what you did not run (Firestore, a browser, a real device) instead of implying it was checked.
