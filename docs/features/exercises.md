# Exercises: grammar, reading and rewrite sets

Practice for one Day's written questions: pick an answer and see at once if it is right, or rewrite a sentence and compare.
The same question screen also runs [listening](listening.md) sets; its cards and layout are reused by the [exam room](exam-room.md).

## What the learner sees

| Route (under `web/app/(site)/`) | Screen |
| --- | --- |
| `day/[slug]/exercises` | [ExerciseIndexScreen](../../web/features/exercises/ExerciseIndexScreen.js): one card per set, with a count or a "self-check" badge |
| `day/[slug]/exercises/[setId]` | [ExerciseSetScreen](../../web/features/exercises/ExerciseSetScreen.js) → [PracticeSet](../../web/features/questions/PracticeSet.js) |

- The list is titled "Reading practice" if any set of the Day has `part: 7`, else "Grammar quiz".
- The set screen shows one group of questions, a question navigator, and a footer: Previous, "n/m correct", Retry, Next.
- The last group's button is "Next set" (next in the Day's list) or "Back to list".
- A rewrite set shows a text box and "Show sample answer". It has no score and no Retry.

## How it works

Example: a learner answers a Part 7 question at `/day/day-17/exercises/<setId>`.

1. The route wraps the screen in [DayGate](../../web/features/lesson/components/DayGate.js), which shows a skeleton, an error or 404 until the Day is loaded.
2. [DayProvider](../../web/features/lesson/state/DayProvider.js) calls [loadLesson](../../web/features/lesson/state/loadLesson.js) → [content adapter](../../web/adapters/resources/content.js) → `GET /app/v1/days/:slug/bundle` ([route](../../server/src/routes/app/contentRoutes.js)) → [service](../../server/src/services/content/getDayBundleBySlug.js) → [repository](../../server/src/repositories/contentRepository.js) (cache, then Firestore `bundles/{slug}`).
3. `ExerciseSetScreen` finds the set whose `setPathFromId(id)` equals the URL segment ([setPath](../../packages/shared/setPath.js)).
4. [questionGroups](../../web/features/questions/groups.js) puts adjacent questions with the same passage into one group.
5. [QuestionStage](../../web/features/questions/QuestionStage.js) puts the [Passage](../../web/features/questions/Passage.js) on one side and [QuestionCards](../../web/features/questions/QuestionCards.js) on the other.
6. The learner taps an option. `pick` in `PracticeSet` compares it with `q.answer` in the browser and calls `answer(id, picked, correct)`.
7. [progressActions](../../web/features/progress/progressActions.js) adds 1 to `tries` and writes `{ picked, correct, tries }` to the `listen` bucket in `localStorage`.
8. A signed-in learner's change is pushed after 1.2 s: [ProgressProvider](../../web/features/progress/ProgressProvider.js) → [progress adapter](../../web/adapters/resources/progress.js) → `POST /app/v1/progress/batch` → [service](../../server/src/services/progress/pushProgressChanges.js) → [repository](../../server/src/repositories/progressRepository.js) → `progress/{uid}/answers/{questionId}`. See [progress sync](progress-sync.md).

A choice answer also goes to the [angry chicken](angry-chicken.md), which reacts under the card.

A rewrite set takes steps 1-3, then renders `RewriteCard`. It saves nothing.

## Rules

**Set type**
- A set is a rewrite set only when no question in it has `options` ([exerciseRules](../../web/features/exercises/exerciseRules.js)). Sets store no `kind` or `mode`.
- The content validator wants every exercise question to have `text` and `answer`, `part` to be 5, 6, 7 or absent, and a choice answer to be one of its options ([validate-content](../../scripts/validate-content.mjs)).

**Grouping** (`questionGroups`)
- Only adjacent questions group. The key is Part plus audio URL (Parts 3-4) or Part plus the whole `passage` object (every other Part).
- A question with no such source is its own group. So is every question of a rewrite or dictation set.
- A group's label is one number, or `first–last`.

**Answering and tries**
- Options are the set's `letters` (listening), else `q.choices`, else the sorted keys of `q.options`.
- A tap is ignored while progress is not ready, after the question is correct, or when it repeats the last pick.
- Every other tap counts as one try. A wrong answer can be changed until it is right. Then the options lock and show "Correct on try N".
- Once a question is saved as correct, later answers are never saved over it.
- A question without `answer` saves `correct: null` and says it is not graded.
- **Retry** resets only the current group, on screen, with tries from 0. Moving to another group drops it. Answers given during a retry are still saved for questions not yet correct.
- Across devices `correct` stays true and `tries` takes the maximum ([merge rules](../data-model.md)).

**Scoring**
- Each correct choice question is 1 leaderboard point ([score](../../packages/shared/score.js), [leaderboard](leaderboard.md)).
- The list card shows correct / total per set. It shows no percent for rewrite sets.
- The Day percent counts all exercise questions, rewrite ones included ([summarize](../../web/features/lesson/rules/summarize.js)).

**Navigator**
- A group is `current`, else `wrong` (any saved answer is false), else `correct` (all saved true), else `todo`. It reads saved answers, not the retry state.
- With more than 12 groups (`INLINE_LIMIT`) the chips become a pager, an "All" map and a progress strip.
- A set always opens at its first group.

**Auto-next** (only groups with audio, so listening): when the last answer makes every graded question right and the delay setting is above 0. See [listening](listening.md).

**Layout and passages**
- A group with a passage, photo or graphic gets two columns. Up to 1080px a passage group has "Passage | Questions" tabs; both stay mounted, and each new group opens on Passage.
- From 1081px wide and 600px high the left column scrolls and the passage card is as tall as its text. In a shorter window the card scrolls inside itself; up to 1080px the page scrolls. The Document tabs stick to the top in all three, below the top bar (`--bar-h`) when the page scrolls.
- Parts 5 and 6 lay options out 2x2.
- `passage.documents[]` is used as is. Otherwise `passage.text` is split on lines of 3+ `—`. A table needs 2+ consecutive ` | ` lines with equal, non-empty cells ([documents](../../web/features/exercises/documents.js), [format](../data-model.md)).

## Trade-offs

| Choice | Why | Cost | Alternative |
| --- | --- | --- | --- |
| Set type derived from `options` | Not recorded (the [data model](../data-model.md) states the rule only) | A set cannot mix choice and rewrite questions | A stored `mode` field |
| Grading in the browser | Not recorded. The data model notes the score is computed on the client | Answers are in the bundle; scores can be faked | Grade on the server |
| A solved answer is never overwritten | "Replaying a solved question must never erase earned progress" (comment in `PracticeSet`) | Tries after the first success are lost | Keep a history of attempts |
| Retry is screen state only | Not recorded (inferred: it follows from the rule above) | Retry results vanish on leaving the group | Persist retry rounds |
| Exercise answers share the `listen` bucket | Same `picked/correct/tries` shape (comment in `summarize`) | The name misleads; counts must filter by question id | A separate `answers` bucket locally |
| One screen for listening and exercises | Not recorded | `PracticeSet` carries audio, letters and `renderResponse` branches | Two screens |
| Layout follows content, not Part | Commit `47c7652` "layout follows the content" | Part checks remain for 2x2 and three-across | One layout per Part |
| Tabs keep both panes mounted | So answers are kept (commit `af20d6e`) | Hidden content stays in the DOM | Render one pane |

## Limits and known gaps

- Rewrite drafts and "sample shown" are not saved. They are lost on changing question.
- Looks like: a Day with a rewrite set can never reach 100%. `summarize` counts its questions in the total, but `RewriteCard` never records an answer.
- Looks like: an empty set would crash. `isRewriteSet` is true for `[]`, and `PracticeSet` reads `groups[0].questions`. The validator does not require a non-empty array.
- Looks like: the "Reading" wording comes from two sources. These screens use `part === 7`; the menu and Day row use `day.exerciseLabel` ([activities](../../web/features/lesson/rules/activities.js), [DayRow](../../web/features/lesson/components/DayRow.js)). They can disagree.
- `set.fullAudio` only shows a sentence saying a full track exists. This screen has no player for it.
- There are no explanations for answers ([data model](../data-model.md)).

## Where to change what

| To change X | Files | Check to run |
| --- | --- | --- |
| Rewrite vs choice rule | [exerciseRules](../../web/features/exercises/exerciseRules.js) (also used by the validator) | `npm test`; `npm run validate` with private content |
| Grouping or figures | [groups](../../web/features/questions/groups.js) (also used by the exam) | `npm test`; `npm run test:exam` with private papers |
| Tries, retry, navigator, footer | [PracticeSet](../../web/features/questions/PracticeSet.js) | `npm test`, `npm run build`; try a listening set too |
| Option cards and feedback | [QuestionCards](../../web/features/questions/QuestionCards.js) (practice and exam) | `npm test`, `npm run build`; check the exam room |
| Two columns and tabs | [QuestionStage](../../web/features/questions/QuestionStage.js), [clip.css](../../web/styles/clip.css) | `npm run test:ui-kit`; view at 390px and 1280px |
| Passage and table parsing | [documents](../../web/features/exercises/documents.js), [Passage](../../web/features/questions/Passage.js) | `npm test` |
| Saved answer shape | [progressActions](../../web/features/progress/progressActions.js), [shape](../../packages/shared/progress/shape.js), [merge](../../packages/shared/progress/merge.js) | `npm run test:progress-shape`, `npm run test:merge`, `npm run test:score` |
| Screen text | the components in `web/features/exercises/` | `npm run build` |
