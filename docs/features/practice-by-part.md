# Practice by Part

The learner picks a TOEIC Part (1-7) and gets a round of random questions of that Part. No clock, marked at once.

## What the learner sees

1. `/practice` ([PracticeScreen](../../web/features/practice/PracticeScreen.js)): 10 or 20 questions per round, then one "Practise" button per Part.
2. `/practice/<part>` ([PracticeRoundScreen](../../web/features/practice/PracticeRoundScreen.js)): the round, on the same screen as a lesson set ([PracticeSet](../../web/features/questions/PracticeSet.js) with its `round` prop).
3. The result ([RoundResult](../../web/features/practice/components/RoundResult.js)): right first time, each question, then "Practise the wrong ones", "New questions" or "Choose another Part".

The Exam room result has the same "Practise" button beside each Part. Nothing names the test or year a question comes from.

## How it works

1. The web calls `GET /app/v1/practice-questions?part=5&count=10` (no sign-in, `no-store`).
2. [drawPracticeRound](../../server/src/services/practice/drawPracticeRound.js) reads the list of paper ids (`exam-forms`, cached), picks `PAPERS_PER_ROUND` papers at random and reads only those, from the content cache.
3. [practiceRules](../../server/src/rules/practiceRules.js) shuffles their question groups and takes whole groups until there are at least `count` questions.
4. [round.js](../../web/features/practice/rules/round.js) numbers them from 1, adapts the transcript and scores the round.

## Rules

- A recording or passage is never cut from its questions, so a round can be a little longer than asked. No question repeats in a round; it can come again in a later one.
- A question solved before starts fresh. The round is scored on the first choice.
- Each answer is saved to `answers/{questionId}` as in a lesson, and a correct one counts for the leaderboard the same way. A correct saved answer is never overwritten by a wrong one.
- The round itself is not saved: reloading starts a new one. The round size is kept on the device (`toeic900:practice:size`).
- "Practise the wrong ones" brings back the whole group; the number on the button counts wrong questions only. Unanswered questions are not counted as wrong and their answer stays hidden.
- Part 6 passages are pictures with the paper's own numbers in the blanks, so its questions say `Blank 131`.

## Known gaps

- Recordings still say the number of the original test ("Number 7") while the screen counts from 1.
- The learner may meet the same questions in the Exam room.

## Where to change what

| Change | File | Check |
| --- | --- | --- |
| How a round is drawn | [practiceRules.js](../../server/src/rules/practiceRules.js) | `npm run test:server` |
| Round sizes, numbering, scoring | [round.js](../../web/features/practice/rules/round.js) | `npm run test:practice-round` |
| The question screen | [PracticeSet.js](../../web/features/questions/PracticeSet.js) | `npm run test:chicken-screens` |
