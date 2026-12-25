# Exam room

Full TOEIC Listening & Reading papers (200 questions, Parts 1-7), or one Part at a time, under exam rules.
It belongs to no lesson: a paper is taken whole from one source test, and exam questions never appear in lessons.
[Practice by Part](practice-by-part.md) draws from the same papers.

## What the learner sees

One route, `/exam` ([page](../../web/app/%28site%29/exam/page.js)), with stages held in
[ExamScreen](../../web/features/exam/ExamScreen.js). The URL does not change, so Back cannot rewind a running test.

1. **Picker** ([ExamPicker](../../web/features/exam/components/ExamPicker.js)): test cards with search and a year filter, then one test's card with "Take full test" and "Take this part".
2. **Running** ([ExamRunning](../../web/features/exam/components/ExamRunning.js)): clock, question map, tape or Part label, question stage, Previous / Next, and a separate button that ends the section.
3. **Results** ([ExamResult](../../web/features/exam/components/ExamResult.js)): correct counts in total, by section and by Part (each with a "Practise" link to [Practice by Part](practice-by-part.md)), plus review of wrong and blank questions.

## Angry chicken

Nothing during a running exam. The result screen shows one line from the [angry chicken](angry-chicken.md).

## How it works

Example: a learner takes all of one test.

1. `ExamScreen` calls `useExamList` in [useExamContent](../../web/features/exam/state/useExamContent.js): `GET /app/v1/exam-summaries`, the number, year, counts and times of every test and no question (44 KB for 56 tests, 1.9 KB compressed). No sign-in is needed. Search, the year filter and the pages of 8 work on this list, so it is one request. [ExamPickerSkeleton](../../web/features/exam/components/ExamPickerSkeleton.js) holds the place until it arrives.
2. [listExamSummaries](../../server/src/services/content/listExamSummaries.js) makes the list from every `exam/{form}` document with `usablePaperSummaries` in [paper.js](../../packages/shared/exam/paper.js): only usable papers, sorted by `no`. The list is cached in instance memory and Redis ([content cache](../redis-content-cache.md)); only a miss reads the papers.
3. Opening a test asks for its paper, `GET /app/v1/exams/{form}` (`useOpenedPaper`, about 24 KB compressed). The start buttons are disabled until it is there ("Getting the test…"), so the clock and the tape start on the learner's press. A failed read shows "Try again" above the card.
4. "Take full test" calls `buildPaper(form, null)` in [buildExam.js](../../web/features/exam/rules/buildExam.js). It flattens the sets into questions (each carries its audio, passage, graphic and choices) and makes a Listening and a Reading section.
5. [useExamRun](../../web/features/exam/state/useExamRun.js) holds the current index and the picks. [useTape](../../web/features/exam/state/useTape.js) plays the clips; [useSectionClock](../../web/features/exam/state/useSectionClock.js) counts down.
6. The last clip ends → Reading starts. Reading time runs out, or the learner confirms "Submit test" → `onDone(picked)`.
7. `finish` builds the attempt with `newAttempt`, counts correct answers and calls `saveAttempt` ([progressActions](../../web/features/progress/progressActions.js)). It goes to the `exams` bucket in localStorage, keyed by submit time; with cloud sync on, also to `progress/{uid}/exams/{attemptId}` (see [progress sync](progress-sync.md)).
8. Results show. The question objects for review are kept in React state only.

Publishing is a separate path: `content/exam/<form>.json` → [push-exam](../../scripts/push-exam.mjs) → `listening/` and `exercises/` set items, `exam/{form}`, `examManifests/{form}`.
See [publishing](../how-to/publishing.md), [data model](../data-model.md) and [decision 0011](../decisions/0011-exam-sets-as-library-items.md).

## Rules

**Which papers show**
- `schemaVersion` must be 2 (`SCHEMA_VERSION`) and every question must have an `answer` (`isCompleteForm`). Others are left out of the list by the server, silently.
- The title is `Test {no}`, built from `no`. The picker shows 8 per page (`PAGE_SIZE`); search ignores case and Vietnamese accents.

**Sections and clock**
- A full test has two sections. A single Part is one section with the rules of its side (Listening 1-4, Reading 5-7). Part facts come from [packages/shared/toeic](../../packages/shared/toeic/index.js).
- Reading: 45 s per question (`READING_SECONDS_PER_QUESTION`), so 75 minutes for 100. At 0 the section ends; on the last section that submits.
- Listening: time is the sum of clip lengths, rounded up. The clock is display only; the end of the tape ends the section.
- The clock counts to a real end timestamp (checked every 250 ms), so a throttled hidden tab gives no extra time. It turns "low" at 30 s.

**Moving around**
- Free movement inside the current section, including Listening. Never into another section; a finished section cannot be reopened.
- Previous / Next step a whole clip or passage group (`questionGroups`) and never end a section. Ending one asks for confirmation and shows the blank count.
- Submit counts once, even if time-up and the button happen together.
- Closing or reloading the tab triggers the browser's leave warning. The word lookup bubble is off on `/exam` (see [word lookup](word-lookup.md)).

**Tape**
- Clips play in order, once, with no controls. Changing question does not stop or replay the tape. A clip ending jumps the screen to the next clip's first question.
- The player sits outside `QuestionStage` on purpose: a remount would replay the clip.
- If the browser blocks autoplay, one "Start audio" button appears.

**Grading and review**
- A pick equal to `answer` is correct. Blank is wrong. No 10-990 score: ETS publishes no conversion table.
- Sets without `choices` take them from the option keys, else A-D. Part 2 sets carry A-C (checked by `test:exam`).
- Review opens only wrong or blank questions, with a replayable audio and the transcript. Results page 9 rows at a time.
- "Retake test" repeats the same paper and Part from memory, without a request; `startedAt` as React `key` resets all run state.
- The picker shows "Last attempt" per paper for the full test and for each Part separately.

**Saved attempt**
- Fields: `id` (ISO submit time), `paperId`, `only`, `label`, `learner` (name at that time), `total`, `correct`, `sections`, and `answers[]` of `{ id, no, part, answer, picked }`.
- Attempts never change after submit, so merging two devices is a union of ids.

**Push**
- Set ids must be `<form>-p<part>-<first question>`. A paper over 900,000 bytes (`MAX_BYTES`) or with a silent listening question is refused.
- An unchanged `sourceHash` skips the paper. The run stops before passing `--max-writes` (`DEFAULT_MAX_WRITES` 18,000). The manifest is written last. Redis keys are cleared afterwards.
- Deletes use only ids from that paper's old manifest starting with `<form>-p`. Lessons refuse to list an item with `exam`.

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| One screen, not three routes | A URL change mid-test would let Back lose the attempt (ExamScreen comment) | No link to a paper or result; a running test is not restorable | A route per stage |
| Whole papers only, no mixing | "Test 1" is the same for everyone, so scores compare (ExamScreen, parts.js comments) | No custom or random tests | Draw from a question pool |
| Papers served by the API, not bundled or in git | A bundle exposes questions and answers to anyone who downloads the JS (useExamContent comment) | Needs a fetch; answers still reach the browser in the response | Server-side grading |
| A list without questions, then one paper when it is opened ([decision 0019](../decisions/0019-exam-list-without-questions.md)) | The list used to carry all 56 papers: 5.1 MB, 1.35 MB compressed | A short wait after opening a test on a slow network; two requests | Pages of full papers (about 200 KB each, and search needs every row) |
| Set items plus a whole-paper bundle | One read per paper, and sets stay queryable (decision 0011) | Two copies; ~5,800 writes on a first full push (decision 0011) | Bundle only, or item per question |
| Listening clock follows the tape | A clock would hit 0 early from load gaps and cut the last pause (useSectionClock comment) | A stuck clip stalls the section | Clock ends Listening |
| Correct counts, no scaled score | ETS publishes no table (ExamResult comment) | No 10-990 estimate | An estimated table |

## Limits and known gaps

- A running test is only in memory. A reload loses it. In-app navigation (drawer links, browser Back) gets no warning: only `beforeunload` is handled.
- Past attempts cannot be opened again. Only the last score per paper and Part is shown.
- The clock, tape and run hooks have no test; `test:exam` covers paper building only.
- `push-exam` without a paper id deletes every remote paper that has no local file. An incomplete `content/exam/` therefore removes published papers. Run `--dry` first.
- `push-exam` does not check for missing answers; such a paper publishes and then never shows.
- Looks like: a clip that fails to load stalls Listening. `Tape` has `onEnded` but no `onError`, and the listening clock reaching 0 ends nothing. The end-section button still works.
- Looks like: signing in or out during a test restarts the section clock. `update` in ProgressProvider depends on `online`, and `finish` on `learner`; either gives a new `onTimeUp`, which is a dependency of the clock effect.
- `GET /app/v1/exams` (every full paper) is only there for browser tabs opened before the list changed. Remove it once the logs show no calls.

## Where to change what

| To change X | Files | Check to run |
| --- | --- | --- |
| Part facts, reading time, which papers are complete | [parts.js](../../packages/shared/exam/parts.js), [paper.js](../../packages/shared/exam/paper.js), [TOEIC constants](../../packages/shared/toeic/parts.js) | `npm run test:exam` (needs private papers), `npm run test:toeic-types` |
| Section times, the list's summary | [paper.js](../../packages/shared/exam/paper.js) (web and server). After a deploy that changes it, delete the Redis key `content:exam-summaries`: the old list stays up to 7 days | `npm run test:exam-summary` |
| Paper assembly, attempt shape | [buildExam.js](../../web/features/exam/rules/buildExam.js) | `npm run test:exam`; for the attempt also `npm run test:progress-shape`, `npm run test:merge` |
| Sections, clock, tape, navigation | [state/](../../web/features/exam/state/useExamRun.js), [ExamRunning](../../web/features/exam/components/ExamRunning.js), [ExamQuestion](../../web/features/exam/components/ExamQuestion.js) (`Tape`) | `npm run build`, then try one Part of each side by hand |
| Picker, results, review | [components/](../../web/features/exam/components/ExamPicker.js) | `npm run build` |
| Shared question cards and layout | [QuestionCards](../../web/features/questions/QuestionCards.js), [QuestionStage](../../web/features/questions/QuestionStage.js) (also used by [listening](listening.md) and [exercises](exercises.md)) | `npm test`, `npm run build` |
| Exam API | [contentRoutes](../../server/src/routes/app/contentRoutes.js), [contentRepository](../../server/src/repositories/contentRepository.js) | `npm run test:server` |
| Push data shape | [push-exam](../../scripts/push-exam.mjs), [examItems](../../scripts/lib/examItems.mjs) | `npm test`, then `npm run push-exam -- --dry` (reads Firestore) |
