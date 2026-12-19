// Progress changed since the cursor, already in the app's flat store shape, so the web just merges it.
// Without `limit`: everything, with one old-format cursor (old web clients keep working).
// With `limit`: one page of at most `limit` docs, `more`, and a `page` token for the next call;
// the new-format cursor comes only with the last page.

import {
  COLLECTIONS,
  refuseInvalidPagingParams,
  laterSyncMark,
  syncMarksFromCursor,
  pagePositionFromToken,
  stateFromDocs,
  cursorFromSyncMarks,
  pageTokenFromPosition,
} from '../../rules/progressRules.js';

/**
 * The learner's progress changed since a cursor, in the app's flat store shape: everything (old clients) or
 * one page when `limit` is sent.
 * @param {Dependencies} dependencies - uses progressRepository
 * @param {string} learnerId - the learner's Firebase uid
 * @param {{ since?: string, limit?: number, page?: string }} pullRequest - the cursor, page size and page token
 * @returns {Promise<object>} `{ state, cursor }`, or with `limit` `{ state, more: true, page }` / `{ state, more: false, cursor }`
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function pullProgressChanges({ progressRepository }, learnerId, { since, limit, page }) {
  refuseInvalidPagingParams({ since, limit, page });
  return limit
    ? pullOnePageOfChanges(progressRepository, learnerId, { since, limit, page })
    : pullAllChangesSince(progressRepository, learnerId, since);
}

/**
 * Old clients: every change in one answer, and the newest mark seen as one old-format cursor.
 * @param {object} progressRepository - the progress repository
 * @param {string} learnerId - the learner's Firebase uid
 * @param {string | undefined} since - the cursor sent
 * @returns {Promise<{ state: object, cursor: string | null }>}
 */
async function pullAllChangesSince(progressRepository, learnerId, since) {
  const marks = syncMarksFromCursor(since);
  const changesOfEachCollection = await Promise.all(
    COLLECTIONS.map((name) => progressRepository.readDocumentsChangedSince(learnerId, name, { since: marks[name] })),
  );
  const rows = Object.fromEntries(
    COLLECTIONS.map((name, index) => [name, changesOfEachCollection[index].map(({ id, data }) => ({ id, ...data }))]),
  );
  const newestMarkSent = Object.values(marks).reduce(laterSyncMark, null);
  const newestMark = changesOfEachCollection
    .flat()
    .map((changedDocument) => changedDocument.syncedAt)
    .reduce(laterSyncMark, newestMarkSent);
  return { state: stateFromDocs(rows), cursor: newestMark };
}

/**
 * New clients: one page, then either a `page` token to go on or, on the last page, the new-format cursor.
 * @param {object} progressRepository - the progress repository
 * @param {string} learnerId - the learner's Firebase uid
 * @param {{ since?: string, limit: number, page?: string }} pullRequest - the cursor, page size and page token
 * @returns {Promise<object>} `{ state, more: true, page }` or `{ state, more: false, cursor }`
 */
async function pullOnePageOfChanges(progressRepository, learnerId, { since, limit, page }) {
  const after = page ? pagePositionFromToken(page) : null;
  const { rows, marks, last, more } = await readOnePageOfChanges(progressRepository, learnerId, {
    marks: after ? after.marks : syncMarksFromCursor(since),
    after,
    limit,
  });
  const state = stateFromDocs(rows);
  return more
    ? { state, more, page: pageTokenFromPosition(last, marks) }
    : { state, more, cursor: cursorFromSyncMarks(marks) };
}

/**
 * One page of at most `limit` docs, walking the collections in COLLECTIONS order; each is read in
 * (syncedAt, doc id) order so a page may stop inside a group of docs written at the same time.
 * @param {object} progressRepository - the progress repository
 * @param {string} learnerId - the learner's Firebase uid
 * @param {{ marks: object, after: object | null, limit: number }} walk - each collection's mark, the last doc of the
 *   previous page (`{ collection, syncedAt, docId }`) or null, and the page size
 * @returns {Promise<{ rows: object, marks: object, last: object | null, more: boolean }>} the docs per collection,
 *   each collection's newest mark so far, the last doc returned, and whether more remain
 */
async function readOnePageOfChanges(progressRepository, learnerId, { marks, after, limit }) {
  const rows = Object.fromEntries(COLLECTIONS.map((name) => [name, []]));
  const newMarks = { ...marks };
  let last = null;
  let roomLeftOnPage = limit;
  for (const name of COLLECTIONS.slice(after ? COLLECTIONS.indexOf(after.collection) : 0)) {
    const isResumedCollection = after && after.collection === name;
    // One more than the page has room for: if it comes back, this collection has more and the page stops here.
    const changedDocuments = await progressRepository.readDocumentsChangedSince(learnerId, name, {
      since: isResumedCollection ? null : marks[name],
      after: isResumedCollection ? after : null,
      limit: roomLeftOnPage + 1,
    });
    const documentsOnThisPage = changedDocuments.slice(0, roomLeftOnPage);
    for (const changedDocument of documentsOnThisPage) {
      rows[name].push({ id: changedDocument.id, ...changedDocument.data });
      last = { collection: name, syncedAt: changedDocument.syncedAt, docId: changedDocument.id };
      newMarks[name] = changedDocument.syncedAt;
    }
    roomLeftOnPage -= documentsOnThisPage.length;
    if (changedDocuments.length > documentsOnThisPage.length) return { rows, marks: newMarks, last, more: true };
  }
  return { rows, marks: newMarks, last, more: false };
}
