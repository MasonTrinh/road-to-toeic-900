const DONE_PERCENT = 100;

/**
 * The lesson to do next: the furthest one the learner has started, or the one after it when it is finished.
 * Not "the first unfinished lesson": someone on lesson 12 with lesson 1 at 90% would be sent back for ever.
 * @param {{no: number, slug: string}[]} days
 * @param {Object<string, number>} dayPercent - Percent done by lesson slug.
 * @returns {?object} One of `days`, or null when the last lesson is finished or there are no lessons.
 */
export function nextLesson(days, dayPercent) {
  const inOrder = [...days].sort((left, right) => left.no - right.no);
  const furthest = inOrder.findLastIndex((day) => dayPercent[day.slug] > 0);
  if (furthest < 0) return inOrder[0] ?? null;
  const isFinished = dayPercent[inOrder[furthest].slug] >= DONE_PERCENT;
  return inOrder[isFinished ? furthest + 1 : furthest] ?? null;
}
