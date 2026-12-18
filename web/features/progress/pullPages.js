// Pulls every page of /progress/changes and merges them into one partial store, so the sync engine
// sees all of it at once (it pushes every key the pulled store lacks on a fresh sync).
// Pure: `fetchPage` is passed in, so this runs without the network (scripts/test-progress-engine.mjs).

import { mergeDay } from '@road-to-toeic/shared/progress/merge.js';

/**
 * `fetchPage({ since, limit, page })` → `{ state, more?, page?, cursor? }`. A server from before paging
 * ignores `limit` and sends no `more`: that one answer is everything. Any failed page throws, so the
 * caller keeps its old cursor.
 * @returns {{ state, cursor }} the merged state and the cursor of the last page (the old one if the server sent none)
 */
export async function pullPages({ fetchPage, since, limit }) {
  let answer = await fetchPage({ since, limit });
  let state = answer.state;
  while (answer.more) {
    if (!answer.page) throw new Error('The server said more but sent no page.');
    answer = await fetchPage({ limit, page: answer.page });
    state = mergeDay(state, answer.state);
  }
  return { state, cursor: answer.cursor || since };
}
