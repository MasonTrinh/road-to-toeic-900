// What a practice screen or an exam result hands to the share button. No React; tested by: npm run test:share.

import { formOfQuestion } from './shareLink.js';

/**
 * Shares one answered question.
 * @param {{question: object, result: object, place: ?string, part: ?number}} answered - `result` is its kept result
 *   `{ picked, correct }`; `place` as in shareLink.js
 * @returns {object} for ShareButton
 */
export function questionShare({ question, result, place, part }) {
  return { kind: 'question', place, questionId: question.id, picked: result.correct ? null : result.picked, part };
}

/**
 * Shares a finished set or round.
 * @param {{questions: object[], resultOf: (question: object) => ?object, place: ?string, part: ?number}} finished -
 *   questions without an answer key are left out
 * @returns {object} for ShareButton
 */
export function setShare({ questions, resultOf, place, part }) {
  const graded = questions.filter((question) => question.answer);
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
    scores: sections.map((section) => section.correct),
    sections: sections.map(({ label, correct, count }) => ({ label, correct, count })),
  };
}

/**
 * The questions a link asks for, in its order.
 * @param {object} share - of kind 'question' or 'set', from shareFromQuery
 * @returns {string[]} ids; empty for a whole lesson set
 */
export function questionIdsOf(share) {
  return share.kind === 'question' ? [share.questionId] : share.questionIds;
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
