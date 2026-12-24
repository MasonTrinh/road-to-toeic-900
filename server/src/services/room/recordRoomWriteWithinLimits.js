// The limits on creating and joining rooms, counted in Redis: a caller's minute and day, then the site's day.

import {
  ROOM_WRITES_PER_CALLER_DAY,
  ROOM_WRITES_PER_CALLER_MINUTE,
  ROOM_WRITES_PER_DAY,
  roomCallerDayCounter,
  roomCallerMinuteCounter,
  roomSiteDayCounter,
} from '../../rules/roomRules.js';
import { httpError } from '../../utils/httpError.js';

/**
 * Counts one room write, and refuses it at the first limit it is over.
 * @param {Dependencies} dependencies - uses limitCounter, now
 * @param {string} callerKey - the learnerId, else the IP address
 * @returns {Promise<void>} throws 429 with a code, or 503 when the count cannot be kept
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function recordRoomWriteWithinLimits({ limitCounter, now }, callerKey) {
  const writtenAt = now();
  if ((await countOrClose(limitCounter, roomCallerMinuteCounter(callerKey, writtenAt))) > ROOM_WRITES_PER_CALLER_MINUTE)
    throw limitReached('Too many results at once. Try again in a minute.', 'room_caller_minute_limit');
  if ((await countOrClose(limitCounter, roomCallerDayCounter(callerKey, writtenAt))) > ROOM_WRITES_PER_CALLER_DAY)
    throw limitReached('You have shared all you can today. Try again tomorrow.', 'room_caller_day_limit');
  if ((await countOrClose(limitCounter, roomSiteDayCounter(writtenAt))) > ROOM_WRITES_PER_DAY)
    throw limitReached('Sharing is full for today. Try again tomorrow.', 'room_site_day_limit');
}

/**
 * Adds one to a counter. Rooms that cannot count stay closed, so they cannot use up Firestore's free writes.
 * @param {{ countOneMore: Function }} limitCounter - the Redis counter
 * @param {{ key: string, ttlSeconds: number }} counter - which count and how long it lives
 * @returns {Promise<number>} the new count; throws 503 when Redis fails or is not set up
 */
async function countOrClose(limitCounter, { key, ttlSeconds }) {
  try {
    return await limitCounter.countOneMore(key, ttlSeconds);
  } catch (error) {
    throw httpError(503, 'Sharing is closed right now.', `room counter failed: ${error.message}`);
  }
}

/**
 * The 429 of one of the room limits.
 * @param {string} publicMessage - what the caller sees
 * @param {string} publicCode - which limit, for the web app
 * @returns {Error} the error to throw
 */
function limitReached(publicMessage, publicCode) {
  return Object.assign(httpError(429, publicMessage), { publicCode });
}
