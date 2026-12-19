# fixes-from-owner-app-test — progress

Branch: `bugfix/fixes-from-owner-app-test` · PR #4 (not merged) · head `fc17e62`
Rule: code only, no tests (owner tests). Do NOT read Firestore before **2026-12-19 15:00 (Vietnam)** — daily read quota was used up.

## Done
- PR #4 original work (items 1–11 in the PR description): see PR. Head was `cabf8ed`.
- `fc17e62` — vocabulary page redesign + meta cleanup (code only, NOT tested, NOT run):
  - Server: `GET /vocabulary?limit&after`, `GET /vocabulary/by-ids?ids=a&ids=b` (max 50), `GET /vocabulary/find?text=`; old `/vocabulary/phases` and `/vocabulary/index/:phase` removed. openapi, content.test.js and fakes.js updated to match (not run).
  - Web: tabs Starred / All / My words (tab "To review" and Phase tabs removed); All pages by id with a "Load more words" button; `#` column dropped on this page only (`VocabRow showNo={false}`); `web/services/vocabularyService.js` replaces `vocabularyIndexService.js`; word lookup uses `/vocabulary/find`.
  - Scripts: `push-content.mjs` no longer writes `meta/*`; removed `scripts/lib/vocabulary-index.mjs` and `remove-vocabulary-unused-fields/step5-phase-indexes.mjs`; `test-vocabulary-numbers.mjs` and `test-saved-cards.mjs` edited to match (not run).
  - Docs: `docs/data-model.md`, `docs/db-design.html`, ADR 0005, `paths.js` comment.
  - New command `scripts/commands/delete-meta-vocabulary-docs` (see below).
  - New report `docs/data-model-report.html` (current data model, collections and fields, legacy list, review points).

- Home page progress bars from `customer.dayPercent` (code only, NOT run, NOT tested; moved here from branch `feature/day-percent`, commit `d39edc3`):
  - The home page used to load the full bundle of every lesson in the open Phase (about 2.5 MB for Phase 3) just to draw the bars. It now builds its cards from `/days`; a lesson's bundle loads only when it is opened. `useDayList.js` is deleted.
  - Server: `PATCH /me` accepts `dayPercent` (`{ "day-21": 8 }`, key `^day-\d{1,3}$`, 0-100), `GET /me` returns it, a map merges key by key.
  - Web: `CustomerProvider` keeps `dayPercent` (localStorage for guests, cloud for Google users, batched save after 4 s, flush when the tab hides); `DayProvider` recomputes the open lesson's percent from the merged progress, only after the first sync; `DayRow`/`HomeScreen` read it.
  - `push-content.mjs`: `counts.grammar` added so Day 1-2 keep "6 structures" on the card (see the command below).
  - Known limits (accepted): a day keeps its old percent until it is opened again (marking words on `/vocabulary` does not move the bars); two devices editing one day offline = last write wins until it is reopened; the card label "reading questions" now follows `exerciseLabel` (check the Day 24 card after deploy).

## Word lookup, saved words and extension keys moved from the web to the API (code only, NOT run, NOT tested)
- Web: `SelectionLookup` calls `POST /app/v1/words/lookup` (`web/services/wordService.js`), `ExtensionKey` calls `POST /app/v1/keys` and `/keys/reset` (`web/services/keyService.js`). Deleted: `web/app/api/words/*`, `web/app/api/extension-key`, and `web/services/{wordLookup,savedWord,extensionKey,wordCaller}Service.js`. Left in the web on purpose: `web/app/api/dev/*` and `themeService` (decision 0007).
- Extension: `background.js` calls `/public/v1/words/*` (lookup POST, check GET, save PUT, undo DELETE) with its own `wordId`; `config.js` needs `API_URL` (new); `manifest.json` lists the API host; `scripts/build-extension-zip.mjs` writes `API_URL` into the zip's config.
- Tests/docs: `scripts/test-words.mjs` now imports the server's `key.rules` and `rateLimit` and checks the extension's `wordId` and the manifest; docs/README, api-server, architecture, data-model, infrastructure, ADR 0005, new ADR 0007, extension/README, openapi.public.yaml.
- Owner to do: (1) rebuild the zip (`npm run build` / `npm run dev`) and reload the extension (anyone on the old version breaks: its routes are gone); locally copy `extension/config.example.js` to `config.js` and set `API_URL` (`http://localhost:8080` for local). (2) Check the SERVER Vercel project has `GEMINI_API_KEY`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`; the web project no longer needs them. (3) The API needs to be deployed with the web (the routes `/app/v1/words/lookup` and `/app/v1/keys` already exist on `main`). (4) Not done: closing browser access in `firestore.rules`.

## `web/services` → `web/adapters`, one error rule, shared hooks, error page (code only, NOT run, NOT tested; ADR 0008)
- Moved: `web/services/*` → `web/adapters/` = `client.js`, `errors.js`, `resources/` (`content`, `customer`, `progress`, `vocabulary`, `words`, `keys`), `hooks/` (`useResource`, `usePagedResource`), `helpers/` (`chunk`, `splitBatches`, `withQuery`, `pullPages`), README; sign-in (`firebase.js`, `authService.js`) → `features/auth/`; `themeService` → `web/adapters/resources/theme.js`; `paths.js` deleted (dead).
- One rule: an API function returns data or THROWS `ApiError` (status 0 = no answer). The `isApiConfigured` guards and the unused `uid` arguments are gone. `errorKind(error)` → `404 | offline | server | signedout | slow | crash`.
- Hooks: `useResource` and `usePagedResource` (web/adapters). Used by `useDayIndex`, `DayProvider`, `useLeaderboard`, `useVocabularyBook`, `useExamContent`, `SelectionLookup`.
- UI: `ErrorScreen` (templates) and `InlineError` (molecules), in `/kit` and `docs/ui-kit.md`; `styles/error.css`; `(site)/not-found.js`, `(site)/error.js` and a catch-all `(site)/[...missing]` so every wrong address gets the site's own 404. Mockup: `docs/error-page-mockup.html`. 33 new strings are translated in `messages.json` (vi/zh/ko).
- Behaviour changes to check by hand: home, exam room, vocabulary tabs, leaderboard and the word card now SHOW an error with Try again instead of an empty list; a lesson that fails to load shows the error page (not the old Notice); open a wrong address like `/abc/def` and a wrong lesson `/day/xyz`; stop the API and reload.
- Not done: a cache in the hooks (lessons keep their own cache in `features/lesson/api.js`); `app/global-error.js` (an error inside the layout itself still shows Next's page); the exam-room "Could not load" has no skeleton.
- `scripts/test-architecture.mjs` rewritten (only `features/auth` imports Firebase; `web/adapters` imports no feature; `shared/ui` never calls the API).

## Redis content cache (PR #13, now in this branch)
The server keeps lessons, exams and vocabulary pages in Upstash Redis for 7 days. `push-content` and `push-exam` clear it. The three data commands below (`add-listening-choices`, `remove-vocabulary-unused-fields`, `remove-content-unused-fields`) now also delete every `content:*` key after a REAL run and print `cache Redis: đã xóa N khóa`. This needs `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in `.env.local` on the machine that runs them; without them it prints `chưa cấu hình ... bỏ qua` and you must delete the `content:*` keys in the Upstash Data Browser by hand, or learners keep the old bundles for up to 7 days (for `add-listening-choices` that means the new web can still crash on the 58 sets). Code only: not run, not tested.
Vocabulary pages (`vocabulary/page|ids|text`) are also kept in Redis: `push-content` now deletes every `content:vocabulary/*` key as well as `days` and `day/<slug>` (the dead `phases` / `index/<phase>` keys are no longer cleared). Code only, not run.

## Commands (all `DRY_RUN = true`, none run on Firestore)
| Command | When | Expected |
| --- | --- | --- |
| `scripts/commands/add-listening-choices` | BEFORE merge, dry run then real | 58 sets; without it the new web crashes on those sets |
| `scripts/commands/remove-vocabulary-unused-fields` | after merge + deploy | 1786 words with `no`/`group`, 1 with `sourceUrls`, 28 numbers change, 0 other changes (step 5 is gone: it no longer touches `meta/*`) |
| `scripts/commands/remove-content-unused-fields` | after the one above | 0 unexpected changes, 0 failures |
| `scripts/commands/delete-meta-vocabulary-docs` (NEW) | only after the new web is deployed | deletes `meta/days`, `meta/vocabulary-{n}`, `meta/vocabulary-phase`; backs up to `content/.backup/`; never touches `meta/theme` |

Backup and `.cache/firebase-admin.json` exist only on the work machine: run the commands there or copy them first.

## Commands to run AFTER 2026-12-19 15:00 for the dayPercent work (none run yet)
- `push-content` for Day 1 and Day 2 only, so `days/{slug}.counts.grammar` exists (until then those two cards lack "N structures"). Needs `content/` + `.cache/firebase-admin.json`; read `docs/publishing.md` first. Check that the owner's content library is synced first (see "Waiting for the owner").
- Optional backfill so existing learners do not see 0% until they open each lesson: a script reading each learner's `progress/{uid}/vocabulary` and `answers`, mapping ids to lessons with the content library and PATCHing `customer/{uid}.dayPercent`. NOT written; it reads every progress doc of every learner once, so only run it with read quota to spare. Ask the owner whether opening each lesson once is enough.

## Not done yet
1. Check the screens at 390 and 1280 with backup data (incl. the new 3-tab Vocabulary page; ui-review skill).
2. After 2026-12-19 15:00: confirm `/app/v1/days/day-1/bundle` is 200, then in order: `add-listening-choices` (dry → real) → merge → wait for deploy and check it runs the new code → `remove-vocabulary-unused-fields` → `remove-content-unused-fields` → compare with `content/.backup/firestore-before-cleanup-2026-12-18/` → `delete-meta-vocabulary-docs` (dry → real) → delete the `AI-generated answers` message and old subtitle keys.
3. ~~Unused `messages.json` keys~~ checked 2026-12-18: "Phase {0}" (HomeScreen.js), "To review" (GameScreen.js), "★ Starred", "My words" are all still used. Nothing to delete.
4. Known limits of the All tab: id string order (`d10-…` before `d2-…`); search and Play games only cover loaded words.

## Waiting for the owner
- Sync the local content library from Firestore before any `push-content` (work-machine copy is older than production).
- Cache lesson content on Vercel so lessons open when the quota is used up.
- Words saved by the extension can duplicate lesson words (the app stars the lesson word instead).
- Spaced-repetition flashcards (`box`, `dueAt`): separate PR (recommended) or inside PR #4 — not chosen yet.

## Later tasks (separate PRs, owner approval needed)
- Language review: `theory` (15 items still say answers came from AI), `grammar`, `meaningVi`/`example.vi`, Vietnamese set titles, word lookup always answering in Vietnamese.
- `day`/`order` fields on `vocabulary/{id}` instead of ids; drop `manifests`, `days/{slug}/collections`; exam restructure (flatten papers, split list from content).

## Local state
- `stash@{0}` on `main`: unfinished 6-line edit to `scripts/validate-content.mjs` (`git stash pop` may conflict, this branch also edits that file).
- Untracked `public/` is not part of this work.
- Abandoned server patch ("server assembles all words") is on the work machine only: `.claude/ship/fixes-from-owner-app-test/abandoned-server-vocabulary-endpoint.patch`. Do not use it.

## Theme through the API (decision 0009)
- Code: `GET/PUT /app/v1/theme` on the server (Redis cache, write replaces it), `web/adapters/resources/theme.js` calls it, `packages/shared/theme.js` holds the ids. Not run, not tested.
- `PUT /app/v1/theme` is NOT protected yet (owner decision, keep it simple): anyone who knows the API address can change the theme. Add a check later (decision 0009). No new env var is needed; the web needs `NEXT_PUBLIC_API_URL`, which it already has.
- Owner to do AFTER it works: close `meta/*` reads in `firestore.rules`, remove `FIREBASE_ADMIN_KEY` from the web project and `firebase-admin` from `web/package.json` (needs `npm install` to refresh the lockfile).
- Run `npm test` in `server/` (new `test/theme.test.js`) and `npm run test:dev-zone` (the event list now derives from the shared ids; needs the workspace linked).
