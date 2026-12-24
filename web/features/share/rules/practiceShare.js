// What a practice screen or an exam result hands to the share button. No React; tested by: npm run test:share.

import { LETTER } from '@road-to-toeic/shared/shareRoom.js';
import { formOfQuestion } from './shareLink.js';

/**
 * Shares one answered question.
 * @param {{question: object, result: object, place: ?string, part: ?number}} answered - `result` is its kept result
 *   `{ picked, correct, firstPicked? }`; `place` as in packages/shared/shareRoom.js
 * @returns {?object} for ShareButton; null when the question is not answered by letter
 */
export function questionShare({ question, result, place, part }) {
  if (!LETTER.test(question.answer)) return null; // a friend answers by letter
  // The first pick is what counts; without it (answered before this screen opened) only the latest one is known.
  const picked = result.firstPicked ?? result.picked;
  const isRight = result.firstPicked ? picked === question.answer : result.correct;
  return { kind: 'question', place, questionId: question.id, picked: isRight ? null : picked, part };
}

/**
 * The first pick of a question after one more answer.
 * @param {?{picked?: string}} previous - the result before this pick; no `picked` before the first answer and after Retry
 * @param {?string} known - the first pick remembered so far
 * @param {string} picked - the letter just picked
 * @returns {string} the first pick
 */
export function firstPickOf(previous, known, picked) {
  return previous?.picked ? (known ?? previous.picked) : picked;
}

/**
 * Shares a finished set or round.
 * @param {{questions: object[], resultOf: (question: object) => ?object, place: ?string, part: ?number}} finished -
 *   only questions answered by letter are kept: they are the ones a friend is given
 * @returns {object} for ShareButton
 */
export function setShare({ questions, resultOf, place, part }) {
  const graded = questions.filter((question) => LETTER.test(question.answer));
  return {
    kind: 'set',
    place,
    questionIds: place ? [] : graded.map((question) => question.id),
    results: graded.map((question) => isRightFirstTime(resultOf(question))),
    part,
  };
}

/**
 * Shares an exam attempt.
 * @param {{paperId: string, only: ?number}} attempt - as saved
 * @param {{label: string, correct: number, count: number}[]} sections - its score per section
 * @returns {object} for ShareButton
 */
export function examShare({ paperId, only }, sections) {
  return {
    kind: 'exam',
    form: paperId,
    part: only ?? null,
    sections: sections.map(({ label, correct, count }) => ({ label, correct, count })),
  };
}

/**
 * The questions a room asks for, in its order.
 * @param {object} content - of kind 'question' or 'set'
 * @returns {string[]} ids; empty for a whole lesson set
 */
export function questionIdsOf(content) {
  return content.kind === 'question' ? [content.questionId] : content.questionIds;
}

/**
 * The test papers needed to find those questions.
 * @param {string[]} questionIds - of a round
 * @returns {string[]} each paper once
 */
export function formsOf(questionIds) {
  return [...new Set(questionIds.map(formOfQuestion))];
}

/**
 * Whether a question was right at the first try.
 * @param {?{correct: boolean, tries?: number}} result - the kept result
 * @returns {boolean} false also when it was not answered
 */
function isRightFirstTime(result) {
  return Boolean(result?.correct) && (result.tries ?? 1) <= 1;
}
