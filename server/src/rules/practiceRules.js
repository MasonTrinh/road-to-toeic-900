// How a practice round is drawn from the test papers. Pure: the caller passes the papers and the random source.

export const PRACTICE_PART_MIN = 1;
export const PRACTICE_PART_MAX = 7;
export const PRACTICE_QUESTIONS_MAX = 20;
// Papers read for one round. A paper has 6 Part 1 questions, the fewest of all Parts, so 4 papers cover 20 questions.
export const PAPERS_PER_ROUND = 4;

// Questions of these Parts stand alone; those of Parts 3, 4, 6 and 7 share a recording or a passage.
const SINGLE_QUESTION_PARTS = [1, 2, 5];

/**
 * Random question groups of one Part, whole, until they hold at least `count` questions.
 * @param {object[]} papers - `exam/{form}` documents
 * @param {{ part: number, count: number, random: () => number }} round - `random` gives 0 ≤ n < 1, like Math.random
 * @returns {object[]} sets as stored in a paper; a set of Parts 1, 2 and 5 holds one question
 */
export function drawPracticeSets(papers, { part, count, random }) {
  const drawnSets = [];
  let drawnCount = 0;
  for (const set of shuffled(gradableSetsOfPart(papers, part), random)) {
    if (drawnCount >= count) break;
    drawnSets.push(set);
    drawnCount += set.questions.length;
  }
  return drawnSets;
}

/**
 * A copy of a list in random order (Fisher–Yates).
 * @param {Array} items - left unchanged
 * @param {() => number} random - gives 0 ≤ n < 1
 * @returns {Array} the same items, shuffled
 */
export function shuffled(items, random) {
  const result = [...items];
  for (let last = result.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1));
    [result[last], result[other]] = [result[other], result[last]];
  }
  return result;
}

/**
 * The sets of one Part whose questions all have an answer, single questions split apart.
 * @param {object[]} papers - `exam/{form}` documents
 * @param {number} part - 1 to 7
 * @returns {object[]} the sets
 */
function gradableSetsOfPart(papers, part) {
  return papers
    .flatMap((paper) => paper.sets || [])
    .filter((set) => set.part === part)
    .flatMap((set) => (SINGLE_QUESTION_PARTS.includes(part) ? oneSetPerQuestion(set) : [set]))
    .filter((set) => set.questions.length > 0 && set.questions.every((question) => question.answer));
}

/**
 * Splits a set into sets of one question each.
 * @param {{ questions: object[] }} set - a stored set
 * @returns {object[]} one set per question, with the other fields of the set
 */
function oneSetPerQuestion(set) {
  return set.questions.map((question) => ({ ...set, id: question.id, questions: [question] }));
}
