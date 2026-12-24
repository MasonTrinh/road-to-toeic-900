// What the chicken says on the page of a share link. No React; tested by: npm run test:share.

import { FRIEND_DARES, FRIEND_VERDICTS, NAMELESS_SENDER } from '@road-to-toeic/shared/angryChicken/lines.js';

/**
 * The dare before the friend answers. It says how the sender did, never what they picked.
 * @param {{kind: string, name: string}} share - from shareFromQuery
 * @param {{correct: number, count: number}} theirScore - of the sender
 * @returns {string} the line
 */
export function dareFor({ kind, name }, theirScore) {
  const line = FRIEND_DARES[kind][isFull(theirScore) ? 'good' : 'bad'];
  return line
    .replace('{name}', name || NAMELESS_SENDER)
    .replace('{score}', `${theirScore.correct}/${theirScore.count}`);
}

/**
 * The verdict once both results are known. Compared by share of right answers: a set may have been edited since.
 * @param {{correct: number, count: number}} myScore - of the friend who opened the link
 * @param {{correct: number, count: number}} theirScore - of the sender
 * @returns {{line: string, isHappy: boolean}} what the chicken says, and whether it is pleased
 */
export function verdictFor(myScore, theirScore) {
  if (isFull(myScore) && isFull(theirScore)) return { line: FRIEND_VERDICTS.bothRight, isHappy: true };
  const lead = myScore.correct * theirScore.count - theirScore.correct * myScore.count;
  if (lead === 0) return { line: FRIEND_VERDICTS.tied, isHappy: false };
  return { line: lead > 0 ? FRIEND_VERDICTS.won : FRIEND_VERDICTS.lost, isHappy: lead > 0 };
}

/**
 * The sender's score in a link to questions.
 * @param {object} share - of kind 'question' or 'set'
 * @returns {{correct: number, count: number}} right the first time
 */
export function scoreOfPractice(share) {
  if (share.kind === 'question') return { correct: share.picked ? 0 : 1, count: 1 };
  return { correct: share.results.filter(Boolean).length, count: share.results.length };
}

/**
 * The score of all sections together.
 * @param {{correct: number, count: number}[]} sections - of an exam
 * @returns {{correct: number, count: number}} the sum
 */
export function scoreOfSections(sections) {
  return {
    correct: sections.reduce((sum, section) => sum + section.correct, 0),
    count: sections.reduce((sum, section) => sum + section.count, 0),
  };
}

/**
 * Whether nothing went wrong.
 * @param {{correct: number, count: number}} score - to look at
 * @returns {boolean} true for all right
 */
function isFull({ correct, count }) {
  return correct === count;
}
