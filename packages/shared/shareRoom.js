// A shared room: what the web and the API server must agree on. Pure, no React; tested by: server/test/room.test.js.

export const NAME_MAX_LENGTH = 24;
/** Questions a room may name one by one: a round of 20 whose last passage has 5. */
export const MAX_QUESTION_IDS = 24;
/** Longest list of results of a set; no set of a lesson comes near it. */
export const MAX_RESULTS = 200;
export const ROOM_PLAYERS_MAX = 50; // PROVISIONAL: no measured basis
/** What the board calls a guest who made the room. */
export const ROOM_OWNER_NAME = 'Room owner';
export const LESSON_PLACE = /^[\w-]+\/(?:listen|exercises)\/[\w-]+$/;
export const EXAM_QUESTION_ID = /^([\w-]+)-q\d+$/;
export const ID = /^[\w-]+$/;
export const LETTER = /^[A-D]$/;
export const RESULTS = /^[01]+$/;

const NAME_PARTS_TO_DROP = /[^\p{L}\p{M}\p{N} ]/gu;

/**
 * A name safe to show: letters, digits and single spaces, cut to the limit.
 * @param {string} name - as typed or as the account has it
 * @returns {string} '' when nothing is left
 */
export function cleanNameOf(name) {
  const plain = name.normalize('NFC').replace(NAME_PARTS_TO_DROP, '').replace(/ +/g, ' ').trim();
  return plain.slice(0, NAME_MAX_LENGTH).trim();
}

/**
 * How many a player got right. Takes the shapes of the room API.
 * @param {{kind: string, count?: number, sections?: {count: number}[]}} content - `room.content`
 * @param {{picked?: ?string, results?: string, scores?: number[]}} result - a player's `result` of the same kind;
 *   `picked` null = right, `results` "1011", `scores` one per section
 * @returns {{correct: number, count: number}}
 */
export function scoreOf(content, result) {
  if (content.kind === 'question') return { correct: result.picked === null ? 1 : 0, count: 1 };
  if (content.kind === 'set') return { correct: sumOf([...result.results].map(Number)), count: content.count };
  return { correct: sumOf(result.scores), count: sumOf(content.sections.map((section) => section.count)) };
}

/**
 * Adds numbers up.
 * @param {number[]} numbers - e.g. [90, 80]
 * @returns {number} 0 for none
 */
function sumOf(numbers) {
  return numbers.reduce((sum, number) => sum + number, 0);
}
