// What a shared link stands for: the address of its room and what the room holds. The right answer is never in it.
// No React; tested by: npm run test:share.

import { EXAM_QUESTION_ID, MAX_QUESTION_IDS, MAX_RESULTS } from '@road-to-toeic/shared/shareRoom.js';

export const SHARE_PATH = '/shared';

/** As the server makes it (server/src/rules/roomRules.js, playerIdOf). */
const PLAYER_ID = /^[0-9a-f]{16}$/;

/**
 * The address a friend opens, without the site.
 * @param {string} roomId - of the room
 * @param {?string} [fromPlayerId] - who sends the link, so its preview shows their result; left out when not known
 * @returns {string} "/shared/abc123?from=0f1e2d3c4b5a6978"
 */
export function roomPathOf(roomId, fromPlayerId) {
  const from = playerIdFrom(fromPlayerId);
  return `${SHARE_PATH}/${roomId}${from ? `?from=${from}` : ''}`;
}

/**
 * A player id out of an address.
 * @param {unknown} value - of `?from=`: anything, also a list when it is repeated
 * @returns {?string} the id; null when it cannot be one
 */
export function playerIdFrom(value) {
  return typeof value === 'string' && PLAYER_ID.test(value) ? value : null;
}

/**
 * The test paper a question id belongs to.
 * @param {string} questionId - "2023-test-3-q105"
 * @returns {?string} "2023-test-3"; null for a lesson question
 */
export function formOfQuestion(questionId) {
  return questionId.match(EXAM_QUESTION_ID)?.[1] ?? null;
}

/**
 * What a room stores for one share.
 * @param {?object} share - from rules/practiceShare.js
 * @returns {?{content: object, result: object}} as in packages/shared/shareRoom.js; null when a friend could not be
 *   given the same questions
 */
export function roomContentOf(share) {
  if (!share) return null;
  if (share.kind === 'exam') return examRoom(share);
  return share.kind === 'question' ? questionRoom(share) : setRoom(share);
}

/**
 * The same questions with the same result give the same key, so they reopen the same room.
 * @param {{content: object, result: object}} shared - from roomContentOf
 * @returns {string} the key
 */
export function resultKeyOf({ content, result }) {
  return JSON.stringify([content, result]);
}

/**
 * The room of one question.
 * @param {object} share - of kind 'question'
 * @returns {?object} null for a question without a lesson and without a test paper
 */
function questionRoom({ place, questionId, picked, part }) {
  if (!place && !formOfQuestion(questionId)) return null;
  return { content: { kind: 'question', place, questionId, part: part ?? null }, result: { picked } };
}

/**
 * The room of a set or a round.
 * @param {object} share - of kind 'set'
 * @returns {?object} null when its questions cannot all be named
 */
function setRoom({ place, questionIds, results, part }) {
  const count = results.length;
  if (!count || count > MAX_RESULTS) return null;
  if (!place && (count > MAX_QUESTION_IDS || !questionIds.every(formOfQuestion))) return null;
  return {
    content: { kind: 'set', place, questionIds, count, part: part ?? null },
    result: { results: results.map(Number).join('') },
  };
}

/**
 * The room of an exam attempt.
 * @param {object} share - of kind 'exam'
 * @returns {object} the content and the result
 */
function examRoom({ form, part, sections }) {
  return {
    content: { kind: 'exam', form, part, sections: sections.map(({ label, count }) => ({ label, count })) },
    result: { scores: sections.map((section) => section.correct) },
  };
}
