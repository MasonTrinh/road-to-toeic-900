// What a share link says. Everything is in the address: nothing is stored on the server. The right answer is never
// written in it. No React; tested by: npm run test:share.

export const SHARE_PATH = '/shared';
export const NAME_MAX_LENGTH = 16;

/** Questions a link may name one by one: a round of 20 whose last passage has 5. */
const MAX_QUESTION_IDS = 24;
/** Longest list of results in a link; no set of a lesson comes near it. */
const MAX_RESULTS = 200;
const LESSON_PLACE = /^[\w-]+\/(?:listen|exercises)\/[\w-]+$/;
const EXAM_QUESTION_ID = /^([\w-]+)-q\d+$/;
const ID = /^[\w-]+$/;
const LETTER = /^[A-D]$/;
const RESULTS = /^[01]+$/;
const SCORES = /^\d{1,3}(?:\.\d{1,3})?$/;
const PART = /^[1-7]$/;
const NAME_PARTS_TO_DROP = /[^\p{L}\p{M}\p{N} ]/gu;

/**
 * The address a friend opens, without the site.
 * @param {object} share - what was done:
 *   `{ kind: 'question', place, questionId, picked }` (`picked` is the first wrong letter, null when it went right),
 *   `{ kind: 'set', place, questionIds, results }` (`results`: right first time or not, one boolean per question),
 *   `{ kind: 'exam', form, part, scores }` (`scores`: right answers per section, in test order).
 *   `place` is "day-4/exercises/p11"; null for questions of a test paper, which are found by their ids.
 * @param {string} [name] - the sender's name; left out when empty
 * @returns {string} e.g. "/shared?at=day-4%2Fexercises%2Fp11&r=10110"
 */
export function sharePathOf(share, name = '') {
  const query = new URLSearchParams();
  if (share.place) query.set('at', share.place);
  if (share.kind === 'question') {
    query.set('q', share.questionId);
    query.set('p', share.picked ?? '');
  }
  if (share.kind === 'set') {
    if (!share.place) query.set('ids', share.questionIds.join('.'));
    query.set('r', share.results.map(Number).join(''));
  }
  if (share.kind === 'exam') {
    query.set('test', share.form);
    if (share.part) query.set('part', share.part);
    query.set('s', share.scores.join('.'));
  }
  const cleanName = cleanNameOf(name);
  if (cleanName) query.set('by', cleanName);
  return `${SHARE_PATH}?${query}`;
}

/**
 * Reads a link back. The address can be edited by anyone, so every part is checked.
 * @param {{get: (key: string) => ?string}} query - URLSearchParams of the address
 * @returns {?object} the share as given to sharePathOf, plus `name` ('' when hidden); null when the link is broken
 */
export function shareFromQuery(query) {
  const name = cleanNameOf(query.get('by') ?? '');
  const share = query.has('test') ? examFrom(query) : query.has('q') ? questionFrom(query) : setFrom(query);
  return share && { ...share, name };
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
 * A name safe to show: letters, digits and single spaces, cut to the limit.
 * @param {string} name - as typed or as read from a link
 * @returns {string} '' when nothing is left
 */
export function cleanNameOf(name) {
  const plain = name.normalize('NFC').replace(NAME_PARTS_TO_DROP, '').replace(/ +/g, ' ').trim();
  return plain.slice(0, NAME_MAX_LENGTH).trim();
}

/**
 * Reads the link of one question.
 * @param {URLSearchParams} query - of the address
 * @returns {?object} null when broken
 */
function questionFrom(query) {
  const questionId = query.get('q');
  const picked = query.get('p') || null;
  const place = placeFrom(query);
  const isFindable = place ? ID.test(questionId) : Boolean(formOfQuestion(questionId));
  if (!isFindable || (picked && !LETTER.test(picked))) return null;
  return { kind: 'question', place, questionId, picked };
}

/**
 * Reads the link of a set or a round.
 * @param {URLSearchParams} query - of the address
 * @returns {?object} null when broken
 */
function setFrom(query) {
  const place = placeFrom(query);
  const results = query.get('r') ?? '';
  const questionIds = place ? [] : (query.get('ids') ?? '').split('.');
  if (!RESULTS.test(results) || results.length > MAX_RESULTS) return null;
  if (!place && (questionIds.length > MAX_QUESTION_IDS || questionIds.length !== results.length)) return null;
  if (!questionIds.every(formOfQuestion)) return null;
  return { kind: 'set', place, questionIds, results: [...results].map((result) => result === '1') };
}

/**
 * Reads the link of an exam attempt.
 * @param {URLSearchParams} query - of the address
 * @returns {?object} null when broken
 */
function examFrom(query) {
  const form = query.get('test');
  const part = query.get('part');
  const scores = query.get('s') ?? '';
  if (!ID.test(form) || !SCORES.test(scores) || (part && !PART.test(part))) return null;
  return { kind: 'exam', form, part: part ? Number(part) : null, scores: scores.split('.').map(Number) };
}

/**
 * The lesson set a link names.
 * @param {URLSearchParams} query - of the address
 * @returns {?string} "day-4/exercises/p11"; null when there is none or it is broken
 */
function placeFrom(query) {
  const place = query.get('at') ?? '';
  return LESSON_PLACE.test(place) ? place : null;
}
