# Data model: Road to TOEIC 900

In one line: **content is a set of independent items, each session is just an ordered list; the app reads one bundle per session; progress is tied to learner + item, not to a session.**

## 1. Content (read by everyone, written only by scripts)

The source lives on disk: `content/library/*` (items) + `content/days/*` (ordered lists). `content/` is gitignored because the material is copyrighted, so **back it up yourself** (`npm run backup`).

| Firestore | What it is | Who reads it |
|---|---|---|
| `vocabulary/{id}` | One document per word; a word does not know its session | **App**: the Vocabulary page pages through it, reads it by id (starred words) and finds a word by its text |
| `theory/{id}` `listening/{id}` `exercises/{id}` `grammar/{id}` | One document per item; an item does not know its session | For browsing and queries only, the app does not read them |
| `manifests/{slug}` | Ordered ID list of one session (built from `content/days/{slug}.json`) | Scripts |
| `bundles/{slug}` | The whole session, pre-assembled (the script enforces a 900,000-byte JSON limit) | **App: 1 read per session** |
| `days/{slug}` | Light metadata + counts, used by the home page | App |
| `days/{slug}/collections/{name}` | Per-part data in the older format | App, when the bundle is missing |
| `meta/theme` | The event currently active site-wide | Server reads over REST, Dev zone writes with the Admin SDK |
| `customer/{uid}` | Name, photo, score, Phase, language, palette and `dayPercent` (percent done per lesson, `{"day-21": 8}`) | Anyone can read it, preferences included. The owner updates it |
| `exam/{form}` | One document per 200-question exam paper: the bundle, built from the items below | App |
| `listening/{setId}` `exercises/{setId}` with `exam` | One document per question set of an exam paper (Parts 1-4 in `listening`, 5-7 in `exercises`), `exam: <form>`, no day | For queries only, the app does not read them |
| `examManifests/{form}` | Ordered set ids of one paper + `sourceHash` | Scripts (`push-exam`) |

A vocabulary word stores no `no` and no `group`: its number (the # column) is its 1-based position in the Day's list, computed by `numberByPosition` in `packages/shared/vocabularyNumbers.js` when the web assembles a Day. The All tab of the Vocabulary page has no number: it lists `vocabulary/{id}` in id order.

`dayPercent` is display-only: the open lesson recomputes its own percent from the merged progress and saves it (`PATCH /me`, batched), so the home page draws its bars without loading any lesson. A lesson nobody has opened since this field existed shows 0, and a day keeps its old number until it is opened again.

A bundle is **derived data**: after changing items or lists, `npm run push-content` rebuilds it. Never edit it by hand.

### Exam papers

A paper's source is `content/exam/<form>.json`; `push-exam` splits it into one item per question set, a manifest and the
bundle `exam/{form}` ([decision 0011](decisions/0011-exam-sets-as-library-items.md)). Paper ids are `<year>-test-<n>`
(`2023-test-3`), `actual-test-<n>`, `allnew-test-<n>`, or `ets-full-1`; a set id is `<form>-p<part>-<first question>`
(`2023-test-3-p3-32`), a question id `<form>-q<number>`. Saved attempts keep these ids, so they never change once published.

- **`exam` marks an exam item.** Lessons never list one (`buildDayFiles` refuses it), so exam questions never reach
  practice. To query exam questions use `where('exam', '>', '')` or `where('exam', '==', form)`; lesson items have no
  `exam` field, and Firestore cannot match a missing field, so "lesson items only" is filtered in code.
- A paper stores no `source`, `note`, `sourceUrl`, `sourceExamId`; a set or question no `sourceId` or `explanation`.

### Session list and content

`listDayMeta()` reads the `days` collection. `fetchDayIndex()` sorts it by `no`.
The home page then loads the full content of the sessions in the open Phase. The app keeps
the list and the successfully loaded sessions in memory until the page is reloaded.

`slug` is the path key and `no` is the display number.
For example `day-25` displays as Day 24. When merging lessons, keep word and question IDs, and check
the old `days/{slug}` on Firestore too. `push-content` only writes the selected sessions, so
removing a slug from `content/days.json` can still leave a duplicate card on the home page.

### Listening groups and shared documents

In Parts 3-4, `web/features/questions/groups.js` groups consecutive questions of a set that share Part and a non-empty audio URL. Questions do not store a group ID. Each group keeps its questions in original order and an index range `from`-`to` (both ends included). Progress is still saved per question ID. No progress migration or bundle re-export is needed.

- The exam's `question.image` or `set.graphic` is shown once for the whole talk. A `graphicTable` can be added next to the image once its cells have been checked against the original. Diagrams and charts stay as images that can be enlarged.
- Parts 6-7 group adjacent questions of the same set and the same `passage`. A different document starts a new group. Parts 1, 2, 5 and text-input exercises show one question at a time. The exam room still records one choice per position on the answer sheet.
- A reading passage can declare `passage.documents[]`. Each document has a `title`, an optional `original.src` and `blocks[]` of paragraphs `{type: 'paragraph', text}` or tables `{type: 'table', caption, columns, rows: [{cells: [...]}]}`. `graphicTable` uses the same table structure. Images must be URLs of already cropped regions.
- With the older `passage.text`, a line of at least three `—` characters separates documents. A table is built only from at least two consecutive lines with cells separated by ` | `, with equal cell counts and no empty cell. Uncertain lines stay as plain text.

**Set ids and URLs.** A listening or exercise set id is `d<number>-<short path>`; its URL segment is the id without that prefix (`d1-p11` is `/day/day-1/listen/p11`, derived by `setPathFromId` in `packages/shared/setPath.js`). The part after the prefix is short, has no diacritics and is unique within a Day's collection. There is no `code` field; ids never change because progress is keyed on them.

**No explanations or question translations.** An exercise question has no `explain` or `vi`, a listening question has no `transcriptVi`, and an exam set or question has no `explanation`; no screen shows them and imports do not create them. What stays: vocabulary `meaningVi` and `example.vi`, grammar and theory `vi`, `nameVi`.

**Set modes.** Listening and exercise sets carry no `kind`, `type`, `mode` or `relatedPart`. A listening set (`part` 1-4, with `choices`: Part 2 is A-C, other Parts A-D or a shorter run from A) opens as multiple choice when every question has an `answer`, with a switch to dictation, and as dictation only when it has no answers. An exercise set (`part` 5-7 or none) whose questions have no `options` is shown as rewrite cards, otherwise as multiple choice.

## 2. Progress (per learner, keyed by item)

```
progress/{uid}/vocabulary/{wordId}  { status?, statusAt?, star?, starAt?, updatedAt, syncedAt }
progress/{uid}/words/{wordId}       { word, pos, ipa, meaningVi, example, voice, context, createdAt, deleted, updatedAt, syncedAt }
progress/{uid}/answers/{questionId} { picked, correct, tries, updatedAt, syncedAt }
progress/{uid}/dictation/{id}       { lines, updatedAt, syncedAt }
progress/{uid}/exams/{attemptId}    { startedAt, attempt, updatedAt, syncedAt }
```

- `words` holds only the CONTENT of words the learner saved (id `my-<word>`, `context` is the sentence at lookup time, deleting writes `deleted: true`). Known / starred state of such a word lives in `vocabulary/{wordId}` like any other word. It does not count toward the leaderboard score. Lookup goes through the API: `POST /app/v1/words/lookup` for the app (requires sign-in; the server holds `GEMINI_API_KEY`) and `POST /public/v1/words/lookup` for the extension. The extension saves with `PUT /public/v1/words/{id}`; a word already saved is answered without calling Gemini. The app itself saves a looked-up word through its progress store, like any other progress. The extension's caller is identified by an API key (`X-Api-Key`) and the server writes with the Admin SDK for that uid only. Keys live in `apiKeys/{uid}` = `{ key, createdAt }`, which browsers cannot read (rules) and only server code touches; Settings shows the key and can replace it. The API server needs `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY` for this (from the Firebase service account; line breaks written as `\n`). Lookups without a key are allowed but limited per address (`LOOKUPS_PER_MINUTE` in `server/src/middleware/limitWordLookupsPerMinute.js`).
- **There is no `day` field**: moving an item to another session loses nobody's progress.
- `updatedAt` = device time (decides who wins a merge). `syncedAt` = server time (so other devices pull only what is new: `where syncedAt > cursor`).
- Nothing is deleted: unstarring writes `star:false`, relearning writes `status:null` (a tombstone) so old copies do not come back.
- Rules: only the owner **who is signed in with Google** (token has an email). Guests keep progress in `localStorage` and can still read public content.

### Merge rules (packages/shared/progress/merge.js)
Per **entry**: the entry with the newer `at` wins; on a tie the JSON is compared (symmetric, swapping sides gives the same result). Exception: `listen.correct` is sticky (once correct, stays correct) and `tries` takes the max.

### Sync (web/features/progress/engine.js + ProgressProvider.js)
1. `localStorage` is what the UI renders from: written immediately, works offline.
2. On sign-in: pull documents newer than the cursor (first time: everything), merge, push the entries this device has newer or the cloud lacks.
3. While signed in, the app collects changes for 1.2 seconds, then writes them in batches of up to 400 documents. If a write fails, the entries stay pending.
4. When the tab is hidden or the network returns, the app retries the pending writes. When the tab becomes visible more than 5 minutes after the last sync, it pulls again.
5. If the read step fails, that sync stops before writing. Signing in with a UID other than the owner of the local store clears the old store. Ownerless guest progress is merged into the account.

**Deploy order:** when adding a collection, deploy `firestore.rules` BEFORE the code. Otherwise the progress pull is denied and the whole sync stops.

## 3. Checks

- `npm run test:content-library` checks IDs, references and orphaned items.
- `npm run test:progress-shape` checks the conversion between local data and Firestore.
- `npm run test:merge` and `npm run test:progress-engine` check merging and sync.

## 4. Operations

| Task | Command |
|---|---|
| Move a prepared session folder into the library | `npm run migrate-content -- <slug>`, then add the slug to `content/days.json` |
| Rebuild the views `content/<slug>/*.json` | `node scripts/build-content.mjs` |
| Upload new media and replace URLs in the source | `npm run push-assets` |
| Build and check sessions | `npm run validate` |
| Publish content (items + manifests + bundles + indexes) | `npm run push-content` |
| Back up Firestore + `content/` | `node scripts/backup-firestore.mjs` |
| Convert old progress to the new shape | `node scripts/migrate-progress.mjs [--dry] [--delete-old]` |
| Rename `extensionKeys` to `apiKeys` (2026-12-19) | `npm run migrate-api-keys -- [--dry]`; after the server deploy, copy again, then `--delete-old` |

See the [README](../README.md) for environment setup and web deployment, and the [publishing guide](how-to/publishing.md) for lessons and exams. Access rules are in [firestore.rules](../firestore.rules).

## 5. With more users
- Bundles + the browser cache keep read cost proportional to the number of session openings, not the number of items.
- Content reads go through instance memory (60 s), then Upstash Redis (7 days, cleared by `push-content` and `push-exam`), then Firestore ([decision 0006](decisions/0006-redis-content-cache.md)). Progress is never cached.
- Firestore's persistent cache could be enabled to reduce repeat reads (not enabled).
- The leaderboard score is computed on the client; preventing cheating needs a Cloud Function (not built).
- A bundle gets close to the 1 MiB document limit if a session grows large: move long audio/text into a second bundle.
