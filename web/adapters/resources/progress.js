'use client';

// Study progress through the API. Doc shapes are in packages/shared/progress/shape.js: each word /
// question / dictation / attempt is its own doc on the server, keyed by item id. Merge rules are in
// packages/shared/progress/merge.js, the sync flow in web/features/progress/engine.js: this file only
// sends and receives. The API knows who is calling from the sign-in token. Every function throws ApiError.

import { docsFor } from '@road-to-toeic/shared/progress/shape.js';
import { pullPages } from '../helpers/pullPages';
import { withQuery } from '../helpers/withQuery';
import { splitBatches } from '../helpers/splitBatches';
import { api } from '../client';

const MAX_WRITES = 400; // per request, the server's limit
const MAX_BYTES = 4_000_000; // under the 4.5 MB request cap of the API host
const PULL_PAGE_LIMIT = 200; // docs per pulled page, the server's largest (server/src/rules/progress.rules.js)

/**
 * Pulls progress written after `cursor` (server time of the write), page by page. A null cursor pulls all.
 * @returns {{ state, cursor }} partial progress store (all pages merged) and the new cursor
 */
export async function pullProgress(cursor) {
  const fetchPage = (query) => api(withQuery('/progress/changes', query), { signedIn: true });
  return pullPages({ fetchPage, since: cursor, limit: PULL_PAGE_LIMIT });
}

/** Writes the edited items (by "bucket/id" key); the server stamps them so other devices pull only what is new. */
export async function pushProgress(state, keys) {
  for (const writes of splitBatches(docsFor(state, keys), { maxCount: MAX_WRITES, maxBytes: MAX_BYTES })) {
    await api('/progress/batch', { method: 'POST', body: { writes }, signedIn: true });
  }
}
