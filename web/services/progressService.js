'use client';

// Study progress through the API. Doc shapes are in packages/shared/progress/shape.js: each word /
// question / dictation / attempt is its own doc on the server, keyed by item id. Merge rules are in
// packages/shared/progress/merge.js, the sync flow in web/features/progress/engine.js: this file only
// sends and receives.

import { docsFor, stateFromDocs } from '@road-to-toeic/shared/progress/shape.js';
import { pullPages } from '../features/progress/pullPages';
import { api, isApiConfigured } from './apiClient';

const MAX_WRITES = 400; // per request, the server's limit
const MAX_BYTES = 4_000_000; // under the 4.5 MB request cap of the API host
const PULL_PAGE_LIMIT = 200; // docs per pulled page, the server's largest (server/src/rules/progress.rules.js)

/**
 * Pulls progress written after `cursor` (server time of the write), page by page. A null cursor pulls all.
 * @returns {{ state, cursor }} partial progress store (all pages merged) and the new cursor
 */
export async function pullProgress(uid, cursor) {
  if (!isApiConfigured || !uid) return { state: stateFromDocs(), cursor };
  const fetchPage = (query) => api(`/progress/changes?${new URLSearchParams(withoutEmpty(query))}`, { signedIn: true });
  return pullPages({ fetchPage, since: cursor, limit: PULL_PAGE_LIMIT });
}

/** Writes the edited items (by "bucket/id" key); the server stamps them so other devices pull only what is new. */
export async function pushProgress(uid, state, keys) {
  if (!isApiConfigured || !uid) return false;
  for (const writes of batches(docsFor(state, keys))) {
    await api('/progress/batch', { method: 'POST', body: { writes }, signedIn: true });
  }
  return true;
}

const withoutEmpty = (query) => Object.fromEntries(Object.entries(query).filter(([, value]) => value));

/** Splits writes into requests under both the count and the size limit. */
function batches(writes) {
  const out = [];
  let current = [];
  let bytes = 0;
  for (const write of writes) {
    const size = JSON.stringify(write).length;
    if (current.length && (current.length >= MAX_WRITES || bytes + size > MAX_BYTES)) {
      out.push(current);
      current = [];
      bytes = 0;
    }
    current.push(write);
    bytes += size;
  }
  if (current.length) out.push(current);
  return out;
}
