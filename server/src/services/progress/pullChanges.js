// Progress changed since the cursor, already in the app's flat store shape, so the web just merges it.
// Without `limit`: everything, with one old-format cursor (old web clients keep working).
// With `limit`: one page of at most `limit` docs, `more`, and a `page` token for the next call;
// the new-format cursor comes only with the last page.

import { checkPagingParams, readCursor, readPage, stateFromDocs, writeCursor, writePage } from '../../rules/progress.rules.js';

export async function pullChanges({ progressRepository }, uid, { since, limit, page }) {
  checkPagingParams({ since, limit, page });
  if (!limit) {
    const { rows, cursor } = await progressRepository.changesSince(uid, readCursor(since));
    return { state: stateFromDocs(rows), cursor };
  }
  const after = page ? readPage(page) : null;
  const { rows, marks, last, more } = await progressRepository.changesPage(uid, { marks: after ? after.marks : readCursor(since), after, limit });
  const state = stateFromDocs(rows);
  return more ? { state, more, page: writePage(last, marks) } : { state, more, cursor: writeCursor(marks) };
}
