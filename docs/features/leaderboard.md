# Leaderboard

A ranking of signed-in learners by how much work they have done.
It sits behind a button, so it does not compete with starting to study.

## What the learner sees

- Lesson list (`/lessons`, [HomeScreen](../../web/features/lesson/HomeScreen.js)): a "Leaderboard" button at the end of the Phase tabs. There is no leaderboard route.
- The button opens a modal ([LeaderboardButton](../../web/features/leaderboard/LeaderboardButton.js)) with the top 3 learners: medal, photo or initial, name, score. In Neobrutalism and Playful Pop a tile of the lesson list opens it (`renderTrigger`).
- Rank 1 is the biggest. Each row has a bar showing its score relative to the leader.
- Your own row says "· you". A signed-in learner ranked below 3 sees their own row under the top 3, with their rank number instead of a medal. It appears once their score has been published on this visit. A guest can read the board and sees a note asking to sign in with Google.
- The button is hidden when Firebase is not configured. It is also absent while the lesson list loads or has failed.
- States: skeletons while loading, an error with retry, "No learners on the leaderboard yet." when empty.

## How it works

Example: Lan is signed in with Google, marks 3 lesson words as known, answers 2 questions correctly, then opens the lesson list.

1. Each action goes into progress: localStorage at once, then the API ([progress sync](progress-sync.md)) into `progress/{uid}/vocabulary` and `progress/{uid}/answers`.
2. On the lesson list, [useLeaderboard](../../web/features/leaderboard/useLeaderboard.js) waits for `synced` from [ProgressProvider](../../web/features/progress/ProgressProvider.js), then 1500 ms (`SETTLE`).
3. It calls `publishScore(uid)` in [adapters/resources/customer.js](../../web/adapters/resources/customer.js): `POST /app/v1/customers/{uid}/score` with the ID token and no body.
4. [authenticateSignedInLearner](../../server/src/middleware/authenticateSignedInLearner.js) verifies the token. [customerController](../../server/src/controllers/customerController.js) calls [publishLearnerScore](../../server/src/services/customer/publishLearnerScore.js).
5. The service asks [progressRepository](../../server/src/repositories/progressRepository.js) for the ids of vocabulary docs with `status == 'known'`, and a count of answer docs with `correct == true`.
6. [leaderboardRules](../../server/src/rules/leaderboardRules.js) turns those into a score with the shared [score.js](../../packages/shared/score.js): 3 + 2 = 5.
7. [customerRepository](../../server/src/repositories/customerRepository.js) merges `name`, `photo`, `score`, `updatedAt` into `customer/{uid}`. Preferences in the same doc stay.
8. Lan opens the modal. `fetchTopScores()` calls `GET /app/v1/customers/top`. [getLeaderboardRows](../../server/src/services/customer/getLeaderboardRows.js) returns `uid`, `name`, `photo`, `score`, highest first.
9. If the modal is already open when the publish succeeds, the hook reloads the board.

## Rules

Score (`scoreOfProgress`):

- 1 point per vocabulary item whose status is `known`. Ids starting with `my-` (self-saved words) score 0.
- 1 point per question with a correct answer (listening and exercise questions share the `answers` collection).
- Stars, dictation and exam attempts score 0.
- The score is absolute, not a percentage, and unweighted.
- It can go down: marking a word unknown, a game miss, or restarting a deck removes `known`.
- Answer points stay in practice sets: [PracticeSet](../../web/features/questions/PracticeSet.js) stops recording a question once it was answered correctly.
- No lesson content is read. Items removed from a lesson still count.

When it is published:

- Only when Firebase is configured, the learner is not anonymous, and the first sync of the session succeeded.
- Only while the button on the lesson list is mounted. Studying elsewhere does not publish until the learner returns to the list.
- Once per mount, and again if `uid`, `synced`, `name`, `photo` or `email` change. A progress change alone does not publish.
- The modal does not need to be open.
- Skipped when the browser has neither a name nor an email.
- A failed publish only logs a console warning. Studying is not interrupted.

Name and photo:

- Both come from the verified ID token (`name`, `picture`), never from the request body.
- An account upgraded from a guest session has neither of its own. [googleProfile](../../web/features/auth/googleProfile.js) copies them from the Google sign-in data to the account and renews the token: right after linking, and on the next visit for older accounts. The row is corrected the next time that learner loads the lesson list.
- Name: trimmed token name, else the email part before `@`, else `Guest learner`. Cut at 60 characters (`DISPLAY_NAME_MAX_LENGTH`).
- Photo: the token picture or `null`.

Top list:

- `LEADERBOARD_ROW_COUNT` = 3. The dialog has one medal per row. No tie-break beyond Firestore's default order. Medals follow position, so ties get different ranks.
- Docs without a `score` field (preferences only) are left out. A score of 0 is listed.
- Reading is open, with no sign-in. It is fetched only when the modal opens, again on each reopen.
- Your own rank comes with the publish answer (`{ score, rank }`): the number of customers sorted before you, plus 1, in the same order as the list. If the publish fails, your row below the top 3 is not shown.

[Firestore rules](../../firestore.rules) for direct client access, which the web no longer uses:

- `customer/{uid}`: anyone reads, preferences included. A signed-in owner with an email can create, update and delete it.
- Allowed keys: `name`, `photo`, `score`, `updatedAt`, `lastPhase`, `palette`, `design`, `dayPercent`.
- If the resulting doc has a `score`: `name` is a 1 to 60 character string and `score` is an integer from 0 to 100000.
- So an owner can still write any score in that range straight to Firestore.
- The old `leaderboard/{uid}` block is still there for [migrate-customer.mjs](../../scripts/migrate-customer.mjs).

## Trade-offs

| Choice | Why | Cost | Alternative |
|---|---|---|---|
| Absolute score | A percentage would rank one finished lesson above 80% of two (`score.js`) | Early starters stay ahead | Percentage |
| Unweighted points | Nothing shows a hard question is worth two words (`score.js`) | All work looks equal | Weights |
| Server counts the score | The browser cannot send a fake number (commit `a688c57`) | Extra reads per publish; progress itself is still client-written | Trust a client score |
| Publish from the lesson list after sync and a delay | An early write records a low score after switching devices (`useLeaderboard.js`) | The board lags behind study | Publish on each progress write |
| Narrow public `customer` doc, progress kept private | The board needs only names and scores (`firestore.rules`, commit `70e1257`) | A second copy of the score | Rank from `/progress` |
| Preferences in the same public doc | They are not sensitive (`firestore.rules`) | Anyone can read them | Separate collection |
| Behind a button | The lesson list is for studying, and unopened boards cost no read (`LeaderboardButton.js`) | Less visible | Table on the lesson list |
| Guests not listed | No name, and each browser gets a new uid (`useLeaderboard.js`) | Guests cannot compete | List anonymous uids |

## Limits and known gaps

- Not cheat-proof. The rules above allow direct score writes, and the next publish only overwrites them if that learner loads the lesson list.
- Also not cheat-proof through the API: progress writes accept any item id and `correct: true` without checking lesson content ([progressSchema](../../server/src/schemas/progressSchema.js)).
- Publishing reads every known-word doc (ids only, still billed) and runs two counts (correct answers, customers ahead), on each visit to the lesson list. See [services and limits](../services-and-limits.md).
- `/customers/top` has no server cache: each open queries Firestore for up to 3 docs.
- Looks like: the email prefix becomes public when the token has no name.
- Looks like: a score can miss the latest answers. The publish does not wait for pending progress writes, and `synced` stays true after a later write fails.
- The `name` and `photo` rules are weak: `name` is checked only when the doc has a `score`, `photo` never.

## Where to change what

| To change | Files | Check to run |
|---|---|---|
| What counts as a point | `packages/shared/score.js`, the two queries in `server/src/rules/leaderboardRules.js` | `npm run test:score`, `npm run test:server` |
| Row count | `server/src/rules/leaderboardRules.js`, `server/openapi.app.yaml` (says 3 rows), `packages/shared/appGuide/account.js`; above 3, also `MEDALS` in `LeaderboardButton.js` and the `.board-*` styles | `npm run test:server`, `npm run test:app-guide` |
| Name length | `server/src/rules/leaderboardRules.js` | `npm run test:server` |
| Fields in a row | `getLeaderboardRows.js`, `LeaderboardButton.js`, `server/openapi.app.yaml` | `npm run test:server`, `npm run build` |
| When the score is published | `web/features/leaderboard/useLeaderboard.js` | `npm run build`, then check signed in and as a guest |
| Modal look | `LeaderboardButton.js`, `web/styles/components.css` (`.board-*`) | `npm run build`, `npm run test:ui-kit` |
| Texts | the components in `web/features/leaderboard/` | `npm run build` |
| Direct client access | `firestore.rules` (published separately from the web build) | No npm script covers rules |

Related: [progress sync](progress-sync.md), [accounts](accounts.md), [data model](../data-model.md).
