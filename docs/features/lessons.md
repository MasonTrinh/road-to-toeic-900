# Lessons

The list of lessons, a lesson's overview and theory screen, and the navigation between them.
It also covers how lesson content is loaded and cached, and how the percent per lesson is kept.

## What the learner sees

| Route | Screen |
| --- | --- |
| [`/lessons`](../../web/app/%28site%29/lessons/page.js) | [HomeScreen](../../web/features/lesson/HomeScreen.js): totals, Phase tabs, one card per lesson of the open Phase with a progress bar |
| [`/day/<slug>`](../../web/app/%28site%29/day/%5Bslug%5D/page.js) | [DayOverviewScreen](../../web/features/lesson/DayOverviewScreen.js): overall bar and one card per activity |
| [`/day/<slug>/theory`](../../web/app/%28site%29/day/%5Bslug%5D/theory/page.js) | [TheoryScreen](../../web/features/theory/TheoryScreen.js): one chapter at a time |
| every page | [AppShell](../../web/features/navigation/AppShell.js): drawer with the lesson tree, icon rail, top bar. In every other design a top bar without the lesson tree, [TileMenu](../../web/features/navigation/TileMenu.js) ([the designs](appearance.md#the-designs)) |

The other activities are covered by [vocabulary](vocabulary.md), [games](games.md), [listening](listening.md) and [exercises](exercises.md).

## How it works

Example: a signed-in learner opens the lesson list, picks lesson 21 (`day-21`) and answers some questions.

1. [SiteDocument](../../web/features/navigation/SiteDocument.js) mounts the providers (auth, progress, customer) around `AppShell`.
2. `HomeScreen` (through [useLessonList](../../web/features/lesson/state/useLessonList.js)) and [NavDrawer](../../web/features/navigation/NavDrawer.js) call [useDayIndex](../../web/features/lesson/state/useDayIndex.js). `fetchDayIndex` in [loadLesson](../../web/features/lesson/state/loadLesson.js) shares one request between them.
3. It calls `GET /app/v1/days` ([content.js](../../web/adapters/resources/content.js)) → [contentRoutes](../../server/src/routes/app/contentRoutes.js) → [contentController](../../server/src/controllers/contentController.js) → [listAllDays](../../server/src/services/content/listAllDays.js) → [contentRepository](../../server/src/repositories/contentRepository.js) → memory, Redis, then Firestore `days`.
4. Each [DayRow](../../web/features/lesson/components/DayRow.js) draws its bar from `dayPercent['day-21']` ([CustomerProvider](../../web/features/customer/CustomerProvider.js)). No lesson content is loaded for the list.
5. Opening the card mounts the [day layout](../../web/app/%28site%29/day/%5Bslug%5D/layout.js), so [DayProvider](../../web/features/lesson/state/DayProvider.js) calls `fetchDay('day-21')` once for all screens of the lesson.
6. `GET /app/v1/days/day-21/bundle` → [getDayBundleBySlug](../../server/src/services/content/getDayBundleBySlug.js): `bundles/day-21`, else the older `days/day-21` and its `collections/*`, else 404.
7. [assemble](../../web/features/lesson/rules/schema.js) turns the files into one object: `grammar`, `theory`, `vocabulary`, `listening`, `exercises` and `has(name)`.
8. [DayGate](../../web/features/lesson/components/DayGate.js) shows the skeleton, the error screen or the screen.
   The skeleton is [DayScreenSkeleton](../../web/features/lesson/components/DayScreenSkeleton.js), shaped like the screen at
   the current address; the route `loading.js` uses the same one. Lesson cards, breadcrumbs and the drawer's lesson
   links use full prefetch (`prefetch`), so a tap normally opens the screen with no route loading screen. A lesson not yet
   loaded in this session still shows the skeleton while its bundle arrives. A card tapped before
   its prefetch arrives keeps its content, dimmed, with a spinner.
9. When progress changes, `DayProvider` recomputes the percent with [summarize](../../web/features/lesson/rules/summarize.js) and calls `setDayPercent`.
10. [useDayPercent](../../web/features/customer/useDayPercent.js) updates state at once (kept in localStorage by [localCustomer](../../web/features/customer/localCustomer.js)) and sends `PATCH /customers/{uid}` after 4 s of quiet. See [accounts](accounts.md) and [progress sync](progress-sync.md).

Publishing writes these documents and clears Redis: [push-content](../../scripts/push-content.mjs). See the [data model](../data-model.md) and [Redis content cache](../redis-content-cache.md).

## Rules

**Home and Phases**
- A Phase is `LESSONS_PER_PHASE` = 10 lesson numbers: `ceil(no / 10)`, at least 1 ([phases.js](../../web/features/lesson/rules/phases.js)). A stored `phase` field is ignored.
- The open tab is the one just clicked, else the saved `lastPhase`, else the first Phase.
- The lesson to do next is a wide card on top of its Phase with the chicken and a Start or Continue button: the furthest lesson with any progress, or the one after it once that is 100% ([nextLesson.js](../../web/features/lesson/rules/nextLesson.js)). Other cards show only their number; a tick means 100%.
- The "Next lesson" card shows only in the last Phase, numbered highest `no` + 1.
- Header totals sum `counts.vocabulary` and `counts.listening` of all lessons. Stats show a skeleton while loading, never 0.
- In Neobrutalism and Playful Pop the same data is drawn by [TileLessonList](../../web/features/lesson/components/TileLessonList.js). Its bubbles (eggs in Playful Pop) are the lesson's percent spread over as many bubbles as it has activities; the list does not know which activity is done.
- A card lists only the non-zero counts ([lessonCounts.js](../../web/features/lesson/rules/lessonCounts.js)). It says "reading questions" when the lesson has an `exerciseLabel`, else "grammar questions".

**Loading and errors**
- The list and each loaded lesson stay in memory until the page reloads. Empty, missing and failed results are not kept, so the next call asks again.
- The list is sorted by `no` in the browser. `title` and `subtitle` pass through [englishLabels](../../web/shared/lib/text/englishLabels.js).
- A 404 from the bundle route means "no such lesson". Other failures show an error screen with retry.
- A collection is used only if `day.collections` names it and the file arrived. A wrong `schemaVersion` (not `SCHEMA_VERSION` = 1) or `day` field throws.
- A word's number is its position in the lesson list, not a stored value.
- Server: a 200 answer gets an ETag and `max-age` = `CONTENT_MAX_AGE_SECONDS` (60). Memory keeps a value 60 s, Redis 7 days (`CONTENT_CACHE_TTL_SECONDS`). Slugs must match `CONTENT_ID_PATTERN`.

**Overview and percent**
- Activity order: theory, flashcards, game, exercises, listening, vocabulary list. A card appears only when the lesson has the collection (theory: `grammar` or `theory`).
- [overview.js](../../web/features/lesson/rules/overview.js) gives every design the same activities, words and counts. [BoardDayOverview](../../web/features/lesson/components/BoardDayOverview.js) (Whiteboard) and [TileDayOverview](../../web/features/lesson/components/TileDayOverview.js) (Neobrutalism, Playful Pop) draw them and mark one to go on with: the first activity of a lesson not started, else the first counted one that is not finished (`nextActivity`).
- Percent = (known words + correct listening + correct exercises) / (words + listening questions + exercise questions), rounded. Theory and games do not count.
- Listening and exercise answers share `progress.listen`, so each is counted by its own question ids.
- The percent is reported only when progress is ready, and for a signed-in learner only after a sync without error.
- It is recomputed, never added up. A lesson not opened keeps its old number (0 if never).
- Accepted values: slug `^day-[0-9]{1,3}$`, whole percent 0-100, Phase 1-99 ([customer.js](../../packages/shared/customer.js)).
- A guest's percents stay on the device. After sign-in the cloud wins, except for lessons computed in this visit. Lessons only the device has are sent once.
- A hidden tab flushes the waiting write. A failed write is retried with the next change of that lesson. Changing user drops the previous learner's values.

**Theory**
- Chapters are the grammar items first, then the theory blocks. The position is not saved and resets when the lesson changes.
- Block types: `aspects`, `notes`, `pairs`, `wordGroups`, `compare`, `table` ([TheoryBlock](../../web/features/theory/TheoryBlock.js)). Another type shows a "not supported" notice.
- Table rows are `{ cells: [...] }` because Firestore cannot store nested arrays.

**Navigation**
- At 1024px and wider the drawer is pinned, except on work screens (`/day/<slug>/<activity>...` or a running exam). The menu button reopens it.
- Below 1024px it is an overlay that closes after a link tap.
- A closed drawer stays closed across pages until you enter or leave a work screen.
- Inside a lesson the drawer expands that lesson and scrolls to it; outside, all are collapsed.

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| The lesson list reads light data and a saved percent | It loaded every bundle of the open Phase, about 2.5 MB for Phase 3 (git `6283714`) | Bars can be old or 0 until a lesson is opened | Load bundles and compute on the list |
| One bundle document per lesson | Read cost follows lessons opened, not item count ([data model](../data-model.md)) | Derived copy to republish; publish rejects over 900,000 bytes | Read each item |
| Content never shipped inside the web app | A bundle would expose answers and transcripts (comment in `content.js`) | No network, no lessons | Static JSON in the build |
| Redis behind instance memory | Free Firestore reads ran out ([0006](../decisions/0006-redis-content-cache.md)) | Another service; changes take up to about 2 minutes to show | CDN versioning, browser cache |
| Phase derived from `no` | A new lesson lands in the right Phase without edits (comment in `phases.js`) | Renumbering moves lessons between Phases | Stored `phase` field |
| Percent recomputed by the open lesson | Two devices cannot add up wrongly (comment in `useDayPercent.js`) | Only opened lessons update | Counters |
| Percent writes batched (4 s) | A burst of answers makes one request (same comment) | A change can be lost if the page dies first | Write per answer |
| Drawer closed on work screens | Not recorded | One extra tap to navigate | Always pinned |

## Limits and known gaps

- A lesson that is already loaded does not see a new publish until the page reloads.
- The two screens name the exercise activity differently: the overview checks for a set with `part === 7`, the drawer and home use `exerciseLabel`.
- Looks like: the "Start exercises" button on the last theory page can never appear. It needs `day.has('translation')`, a collection `loadLesson` does not fetch, and there is no `/day/<slug>/grammar` route. The last page shows a disabled "Next page".
- Looks like: if the lesson list fails, a retry on that screen does not refill the drawer. Each `useDayIndex` holds its own error, and the drawer shows an empty list with no message.
- Looks like: with exactly 10, 20, 30… lessons, the "Next lesson" card sits in the full Phase although its number belongs to the next one.
- The theory URL opened on a lesson with no theory shows no chapter and "1 / 0".
- A lesson removed from the list stays cached in Redis: see [Redis content cache](../redis-content-cache.md).

## Where to change what

| To change | Files | Check to run |
| --- | --- | --- |
| Home layout or cards | `web/features/lesson/HomeScreen.js`, `components/DayRow.js`; `components/BoardLessonList.js` (Whiteboard), `TileLessonList.js` (Neobrutalism, Playful Pop) | `npm run test:ui-kit` |
| Phase grouping | `web/features/lesson/rules/phases.js` | `npm run test:lesson-phases` (needs private content) |
| Activities of a lesson | `rules/activities.js` (which, in what order), `rules/overview.js` (words and counts on the overview) | `npm run build` |
| Percent formula | `rules/summarize.js`, `state/DayProvider.js` | `npm test` |
| Percent saving and limits | `web/features/customer/useDayPercent.js`, `packages/shared/customer.js`, `server/src/schemas/customerSchema.js` | `npm run test:server` |
| Lesson loading or shape | `state/loadLesson.js`, `rules/schema.js`, `scripts/lib/content.mjs` | `npm run test:content-library` (needs private content) |
| Content API or caching | `server/src/repositories/contentRepository.js`, `packages/shared/contentCache.js` | `npm run test:server`, `npm run test:content-cache` |
| Theory block type | `web/features/theory/TheoryBlock.js` | `npm run build`, `npm run check:content` |
| Drawer, rail, work screens | `web/features/navigation/` | `npm run test:architecture`, open at wide and narrow widths |
