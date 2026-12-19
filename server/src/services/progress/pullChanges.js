// Progress changed since the cursor, already in the app's flat store shape, so the web just merges it.
// Without `limit`: everything, with one old-format cursor (old web clients keep working).
// With `limit`: one page of at most `limit` docs, `more`, and a `page` token for the next call;
// the new-format cursor comes only with the last page.

import {
  COLLECTIONS,
  checkPagingParams,
  laterMark,
  readCursor,
  readPage,
  stateFromDocs,
  writeCursor,
  writePage,
} from '../../rules/progressRules.js';

export async function pullChanges({ progressRepository }, uid, { since, limit, page }) {
  checkPagingParams({ since, limit, page });
  if (!limit) {
    const { rows, cursor } = await allChanges(progressRepository, uid, readCursor(since));
    return { state: stateFromDocs(rows), cursor };
  }
  const after = page ? readPage(page) : null;
  const { rows, marks, last, more } = await pageOfChanges(progressRepository, uid, {
    marks: after ? after.marks : readCursor(since),
    after,
    limit,
  });
  const state = stateFromDocs(rows);
  return more ? { state, more, page: writePage(last, marks) } : { state, more, cursor: writeCursor(marks) };
}

/** Every doc written after each collection's mark (all when null), and the newest mark seen as one old-format cursor. */
async function allChanges(progressRepository, uid, marks) {
  let newest = Object.values(marks).reduce(laterMark, null);
  const rows = {};
  await Promise.all(
    COLLECTIONS.map(async (name) => {
      const docs = await progressRepository.readChanges(uid, name, { since: marks[name] });
      rows[name] = docs.map(({ id, data }) => ({ id, ...data }));
      for (const doc of docs) newest = laterMark(newest, doc.syncedAt);
    }),
  );
  return { rows, cursor: newest };
}

/**
 * One page of at most `limit` docs, walking the collections in COLLECTIONS order; each is read in
 * (syncedAt, doc id) order so a page may stop inside a group of docs written at the same time.
 * `after` = last doc of the previous page ({ collection, syncedAt, docId }) or null.
 * Returns the docs, `more`, `last` (the last doc returned) and each collection's newest mark so far.
 */
async function pageOfChanges(progressRepository, uid, { marks, after, limit }) {
  const rows = Object.fromEntries(COLLECTIONS.map((name) => [name, []]));
  const newMarks = { ...marks };
  let last = null;
  let remaining = limit;
  for (const name of COLLECTIONS.slice(after ? COLLECTIONS.indexOf(after.collection) : 0)) {
    const resumed = after && after.collection === name;
    // One more than we can take: if it comes back, this collection has more and the page stops here.
    const found = await progressRepository.readChanges(uid, name, {
      since: resumed ? null : marks[name],
      after: resumed ? after : null,
      limit: remaining + 1,
    });
    const taken = found.slice(0, remaining);
    for (const doc of taken) {
      rows[name].push({ id: doc.id, ...doc.data });
      last = { collection: name, syncedAt: doc.syncedAt, docId: doc.id };
      newMarks[name] = doc.syncedAt;
    }
    remaining -= taken.length;
    if (found.length > taken.length) return { rows, marks: newMarks, last, more: true };
  }
  return { rows, marks: newMarks, last, more: false };
}
