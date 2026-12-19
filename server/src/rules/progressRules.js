// Limits on progress writes, and the sync mark, cursor and page token texts. The doc shapes themselves are in
// packages/shared/progress/shape.js.

import { COLLECTIONS } from '../../../packages/shared/progress/shape.js';
import { httpError } from '../utils/httpError.js';

export { COLLECTIONS, stateFromDocs } from '../../../packages/shared/progress/shape.js';

export const FIRESTORE_BATCH_WRITE_LIMIT = 400; // Firestore caps a batch at 500 operations
export const MAX_WRITES_PER_REQUEST = FIRESTORE_BATCH_WRITE_LIMIT;
export const REQUEST_LIMIT_BYTES = 4_500_000; // Vercel Functions refuse request bodies over 4.5 MB
export const ITEM_ID_PATTERN = '^[^/]{1,300}$';
export const MARK_PATTERN = '^\\d{1,12}\\.\\d{9}$'; // one syncedAt as "seconds.nanoseconds"
export const TOKEN_PATTERN = '^[A-Za-z0-9_-]{1,2000}$'; // base64url text of a cursor or a page token
export const CURSOR_PATTERN = `${MARK_PATTERN}|${TOKEN_PATTERN}`; // old cursor (one mark) or new cursor (one mark per collection)
// Largest progress doc measured on real data: 871 B (a saved word). The largest possible one is a full
// 200-question exam attempt, about 16 KB, estimated from its shape (no exam attempts exist yet).
// 200 x 16 KB = 3.2 MB stays under the 4.5 MB Vercel response cap even if a whole page were exam attempts.
export const PAGE_LIMIT_MAX = 200;

const SYNC_MARK_REGEX = new RegExp(MARK_PATTERN);
const DOCUMENT_ID_REGEX = new RegExp(ITEM_ID_PATTERN);
const NANOSECONDS_PER_SECOND = 1_000_000_000n;
const NANOSECONDS_DIGITS = 9;

/**
 * A sync mark ("seconds.nanoseconds" text) from a Firestore Timestamp's parts; text keeps the full precision.
 * @param {number} seconds - Timestamp.seconds
 * @param {number} nanoseconds - Timestamp.nanoseconds
 * @returns {string} e.g. "1766131200.000000123"
 */
export function syncMarkFromTimestampParts(seconds, nanoseconds) {
  return `${seconds}.${String(nanoseconds).padStart(NANOSECONDS_DIGITS, '0')}`;
}

/**
 * The parts of a sync mark, as numbers, to build a Firestore Timestamp from.
 * @param {string} syncMark - "seconds.nanoseconds"
 * @returns {{ seconds: number, nanoseconds: number }}
 */
export function timestampPartsFromSyncMark(syncMark) {
  const [seconds, nanoseconds] = syncMark.split('.');
  return { seconds: Number(seconds), nanoseconds: Number(nanoseconds) };
}

/**
 * The later of two sync marks; either may be null.
 * @param {string | null} firstMark - a sync mark
 * @param {string | null | undefined} secondMark - another sync mark
 * @returns {string | null} the later one, or null when both are empty
 */
export function laterSyncMark(firstMark, secondMark) {
  if (!firstMark) return secondMark ?? null;
  if (!secondMark) return firstMark;
  return syncMarkOrder(secondMark) > syncMarkOrder(firstMark) ? secondMark : firstMark;
}

/**
 * The mark of each collection from a cursor, old format (one mark) or new (a token holding one per collection).
 * @param {string | undefined} cursor - the `since` the client sent
 * @returns {Record<string, string | null>} `{ vocabulary: "s.n" | null, … }` for every collection; 400 for a bad cursor
 */
export function syncMarksFromCursor(cursor) {
  if (!cursor) return syncMarkForEachCollection(null);
  if (SYNC_MARK_REGEX.test(cursor)) return syncMarkForEachCollection(cursor);
  const marks = decodeToken(cursor, 'cursor');
  if (!isSyncMarksObject(marks)) throw httpError(400, 'Bad cursor.');
  return syncMarkForEachCollection(null, marks);
}

/**
 * New-format cursor text: one mark per collection.
 * @param {Record<string, string | null>} marks - each collection's newest mark
 * @returns {string | null} the cursor, or null when nothing was ever written
 */
export function cursorFromSyncMarks(marks) {
  return COLLECTIONS.some((name) => marks[name]) ? encodeToken(marks) : null;
}

/**
 * The spot in the walk a page token points at.
 * @param {string} pageToken - the `page` the client sent
 * @returns {{ collection: string, syncedAt: string, docId: string, marks: Record<string, string | null> }}
 *   the last doc of the previous page and the marks so far; 400 "Bad page." for a bad token
 */
export function pagePositionFromToken(pageToken) {
  const { collection, syncedAt, docId, marks } = decodeToken(pageToken, 'page') || {};
  if (
    !COLLECTIONS.includes(collection) ||
    typeof syncedAt !== 'string' ||
    !SYNC_MARK_REGEX.test(syncedAt) ||
    typeof docId !== 'string' ||
    !DOCUMENT_ID_REGEX.test(docId) ||
    !isSyncMarksObject(marks)
  )
    throw httpError(400, 'Bad page.');
  return { collection, syncedAt, docId, marks: syncMarkForEachCollection(null, marks) };
}

/**
 * The page token for the next call.
 * @param {{ collection: string, syncedAt: string, docId: string }} lastDocument - the last doc of this page
 * @param {Record<string, string | null>} marks - each collection's newest mark so far
 * @returns {string} base64url text
 */
export function pageTokenFromPosition({ collection, syncedAt, docId }, marks) {
  return encodeToken({ collection, syncedAt, docId, marks });
}

/**
 * Refuses `limit` missing when `page` is sent, and `page` together with `since`.
 * @param {{ since?: string, limit?: number, page?: string }} params - the query of a progress pull
 * @returns {void} throws 400 for a bad combination
 */
export function refuseInvalidPagingParams({ since, limit, page }) {
  if (page && !limit) throw httpError(400, 'page needs limit.');
  if (page && since) throw httpError(400, 'page and since cannot be sent together.');
}

/**
 * A sync mark as one number, to compare two marks exactly.
 * @param {string} syncMark - "seconds.nanoseconds"
 * @returns {bigint} nanoseconds since the epoch
 */
function syncMarkOrder(syncMark) {
  const { seconds, nanoseconds } = timestampPartsFromSyncMark(syncMark);
  return BigInt(seconds) * NANOSECONDS_PER_SECOND + BigInt(nanoseconds);
}

/**
 * A mark for every collection: the one in `marks`, else `markForMissing`.
 * @param {string | null} markForMissing - the mark of collections `marks` does not name
 * @param {Record<string, string | null>} [marks] - known marks
 * @returns {Record<string, string | null>}
 */
function syncMarkForEachCollection(markForMissing, marks = {}) {
  return Object.fromEntries(COLLECTIONS.map((name) => [name, marks[name] || markForMissing]));
}

/**
 * Is this a `{ collection: mark | null }` object naming only known collections.
 * @param {unknown} marks - a decoded cursor or token part
 * @returns {boolean}
 */
function isSyncMarksObject(marks) {
  return (
    Boolean(marks) &&
    typeof marks === 'object' &&
    Object.entries(marks).every(
      ([name, mark]) =>
        COLLECTIONS.includes(name) && (mark === null || (typeof mark === 'string' && SYNC_MARK_REGEX.test(mark))),
    )
  );
}

/**
 * A value as URL-safe token text.
 * @param {unknown} value - any JSON value
 * @returns {string} base64url of its JSON
 */
function encodeToken(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

/**
 * A cursor or page token back to its value.
 * @param {string} encodedToken - base64url text
 * @param {string} tokenKind - 'cursor' or 'page', named in the 400 message
 * @returns {unknown} the value; 400 "Bad <tokenKind>." for text that is not a token
 */
function decodeToken(encodedToken, tokenKind) {
  try {
    return JSON.parse(Buffer.from(encodedToken, 'base64url').toString('utf8'));
  } catch {
    throw httpError(400, `Bad ${tokenKind}.`);
  }
}
