'use client';

import { countExercises, countQuestions } from '@/features/lesson/rules/stats';

/** Number of questions answered correctly in these sets, counting only their ids. */
const countCorrectIn = (sets, answers) =>
  sets.reduce((n, set) => n + set.questions.filter((q) => answers[q.id]?.correct).length, 0);

/** Progress counts for the home page and the lesson overview. */
export function summarize(progress, day) {
  // Progress is one flat store for the learner, so count by the ids of THIS lesson's words.
  const known = day.vocabulary.filter((w) => progress.vocab?.[w.id] === 'known').length;
  const starred = day.vocabulary.filter((w) => progress.star?.[w.id]).length;
  const total = day.vocabulary.length;
  const listenTotal = countQuestions(day);
  // Listening and exercise choice questions are both stored in `progress.listen` (same
  // picked/correct/tries shape), so count by each kind's ids: counting the whole bucket
  // would add exercise questions to the listening bar.
  const listenDone = countCorrectIn(day.listening, progress.listen || {});
  const drillTotal = countExercises(day);
  const drillDone = countCorrectIn(day.exercises, progress.listen || {});

  const denominator = total + listenTotal + drillTotal;
  const percent = denominator
    ? Math.round(((known + listenDone + drillDone) / denominator) * 100)
    : 0;

  return {
    known,
    starred,
    total,
    listenDone,
    listenTotal,
    drillDone,
    drillTotal,
    percent,
  };
}
