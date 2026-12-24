// Shared rooms (`rooms/{roomId}`): their limits, whether content and a result fit together, and what leaves the server.

import { createHash } from 'node:crypto';
import {
  EXAM_QUESTION_ID,
  ID,
  MAX_QUESTION_IDS,
  MAX_RESULTS,
  ROOM_PLAYERS_MAX,
} from '../../../packages/shared/shareRoom.js';

// Creates and joins of the whole site in one UTC day: 10% of Firestore's 20,000 free writes a day.
export const ROOM_WRITES_PER_DAY = 2000;
// PROVISIONAL: no measured basis. High enough for a class behind one Wi-Fi filling a room.
export const ROOM_WRITES_PER_CALLER_MINUTE = 50;
// PROVISIONAL: 10% of the site's day, so one caller cannot use it up for everyone.
export const ROOM_WRITES_PER_CALLER_DAY = 200;
// Short, so a value cached by two joins at once, or by a read racing a join, is soon replaced by the stored one.
export const ROOM_CACHE_TTL_SECONDS = 60;
export const ROOM_SECTIONS_MAX = 2; // Listening and Reading
// Other people see the labels. The longest one the exam room builds is "Part 7 — Reading Comprehension" (30).
export const SECTION_LABEL_MAX_LENGTH = 60;
export const NAMELESS_ACCOUNT_NAME = 'Player';

const PLAYER_ID_LENGTH = 16;
const ONE_MINUTE_SECONDS = 60;
const ONE_DAY_SECONDS = 24 * 60 * ONE_MINUTE_SECONDS;
// How much of an ISO-8601 time names its minute ("2026-12-24T08:00") and its day ("2026-12-24").
const ISO_MINUTE_LENGTH = 16;
const ISO_DAY_LENGTH = 10;

// What makes each kind of content consistent, beyond its schema.
const IS_CONSISTENT = {
  question: ({ place, questionId }) => (place ? ID.test(questionId) : EXAM_QUESTION_ID.test(questionId)),
  set: ({ place, questionIds, count }) =>
    place
      ? questionIds.length === 0
      : questionIds.length === count &&
        count <= MAX_QUESTION_IDS &&
        questionIds.every((questionId) => EXAM_QUESTION_ID.test(questionId)),
  exam: ({ sections }) => sections.every((section) => section.count <= MAX_RESULTS),
};

// Whether a result is one of this content.
const IS_FITTING = {
  question: (content, { picked }) => picked !== undefined,
  set: ({ count }, { results }) => results?.length === count,
  exam: ({ sections }, { scores }) =>
    scores?.length === sections.length && scores.every((score, index) => score <= sections[index].count),
};

/**
 * Do the parts of a room's content agree with each other (ids that can be found, counts that match).
 * @param {object} content - `{ kind: 'question'|'set'|'exam', ... }`, already of the schema's shape
 * @returns {boolean}
 */
export function isContentConsistent(content) {
  return IS_CONSISTENT[content.kind](content);
}

/**
 * Is this a result of this content.
 * @param {object} content - the room's content
 * @param {object} result - `{ picked }`, `{ results: "1011" }` or `{ scores: [90, 80] }`
 * @returns {boolean}
 */
export function isResultFitting(content, result) {
  return IS_FITTING[content.kind](content, result);
}

/**
 * Has the room no place left.
 * @param {{ players: object }} roomDocument - as stored
 * @returns {boolean}
 */
export function isRoomFull(roomDocument) {
  return Object.keys(roomDocument.players).length >= ROOM_PLAYERS_MAX;
}

/**
 * The content as stored: a `part` left out is null (Firestore refuses undefined).
 * @param {object} content - as sent
 * @returns {object} a copy
 */
export function storedContentOf(content) {
  return { ...content, part: content.part ?? null };
}

/**
 * The public id of a player in one room. It does not give away the learnerId or guestKey, and differs per room.
 * @param {string} roomId - e.g. "Jd8sKq0ZpLm2"
 * @param {string} identity - the learnerId of a signed-in learner, else the browser's guestKey
 * @returns {string} 16 hex characters
 */
export function playerIdOf(roomId, identity) {
  return createHash('sha256').update(`${roomId}:${identity}`).digest('hex').slice(0, PLAYER_ID_LENGTH);
}

/**
 * A room as the API answers it: only these fields leave the server; players in the order they played.
 * @param {string} roomId - its id
 * @param {{ createdAt: string, content: object, players: object }} roomDocument - as stored
 * @returns {{ id: string, createdAt: string, content: object, players: object[] }}
 */
export function roomAnswerOf(roomId, { createdAt, content, players }) {
  const listed = Object.entries(players)
    .map(([id, { name, isOwner, result, playedAt }]) => ({ id, name, isOwner, result, playedAt }))
    .sort((first, second) => first.playedAt.localeCompare(second.playedAt));
  return { id: roomId, createdAt, content, players: listed };
}

/**
 * The counter of one caller's room writes in the current minute.
 * @param {string} callerKey - the learnerId, else the IP address
 * @param {string} now - ISO-8601 time
 * @returns {{ key: string, ttlSeconds: number }} the Redis key and its lifetime
 */
export function roomCallerMinuteCounter(callerKey, now) {
  return { key: `room:minute:${callerKey}:${now.slice(0, ISO_MINUTE_LENGTH)}`, ttlSeconds: ONE_MINUTE_SECONDS };
}

/**
 * The counter of one caller's room writes in the current UTC day.
 * @param {string} callerKey - the learnerId, else the IP address
 * @param {string} now - ISO-8601 time
 * @returns {{ key: string, ttlSeconds: number }} the Redis key and its lifetime
 */
export function roomCallerDayCounter(callerKey, now) {
  return { key: `room:caller-day:${callerKey}:${now.slice(0, ISO_DAY_LENGTH)}`, ttlSeconds: ONE_DAY_SECONDS };
}

/**
 * The counter of the whole site's room writes in the current UTC day.
 * @param {string} now - ISO-8601 time
 * @returns {{ key: string, ttlSeconds: number }} the Redis key and its lifetime
 */
export function roomSiteDayCounter(now) {
  return { key: `room:day:${now.slice(0, ISO_DAY_LENGTH)}`, ttlSeconds: ONE_DAY_SECONDS };
}
