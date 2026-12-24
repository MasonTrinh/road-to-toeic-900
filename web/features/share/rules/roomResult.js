// The result a friend puts on the board. No React; tested by: npm run test:share.

/**
 * Whether a test paper still is the one a room was made with.
 * @param {?{sections: {questions: object[]}[]}} paper - from buildPaper; null when nothing is left of it
 * @param {{count: number}[]} sections - of the room's content
 * @returns {boolean} true when the scores of this paper can go on the board
 */
export function isSamePaper(paper, sections) {
  if (paper?.sections.length !== sections.length) return false;
  return paper.sections.every(({ questions }, index) => questions.length === sections[index].count);
}

/**
 * The result of a finished question or set, by first answers.
 * @param {object} content - of the room, of kind 'question' or 'set'
 * @param {string[]} outcomes - 'right' | 'wrong' | 'blank' per question, from firstOutcome
 * @param {?string} firstPicked - the first letter picked for the first question
 * @returns {object} `{ picked }` for one question (null = right), `{ results }` for a set: one digit per question of the
 *   room, also when the lesson was edited since
 */
export function resultOfRound(content, outcomes, firstPicked) {
  if (content.kind === 'question') return { picked: outcomes[0] === 'right' ? null : firstPicked };
  const marks = outcomes.map((outcome) => Number(outcome === 'right')).join('');
  return { results: marks.padEnd(content.count, '0').slice(0, content.count) };
}
