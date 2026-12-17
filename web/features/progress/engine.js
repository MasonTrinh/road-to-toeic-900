// Progress SYNC ENGINE: pure logic, no React, no Firebase. `pull` / `push` are passed
// in, so it is testable with an in-memory fake cloud (scripts/test-progress-engine.mjs).
//
// Model: the LOCAL store (localStorage) is what renders; the cloud shares it between devices.
//   - Each edit stamps `at` (per entry) and marks it "dirty" (not uploaded yet).
//   - flush: upload dirty entries (debounced by the caller).
//   - sync (on sign-in / app open): pull cloud entries NEWER than `cursor` (server time), merge them
//     locally, then push what is newer locally. The first time an account is seen on this device
//     (no cursor) pull everything and consider every entry, pushing only what needs updating:
//     that is when guest progress moves into the account.

import { EMPTY, keyOf, mergeDay } from '@road-to-toeic/shared/progress/merge.js';
import { allKeys, planPush } from '@road-to-toeic/shared/progress/shape.js';

export const EMPTY_META = { owner: null, cursor: null, dirty: {} };

/** Edit one entry: returns a new store with its `at` stamp. */
export function setEntry(state, bucket, id, value, now = new Date().toISOString()) {
  return {
    ...state,
    [bucket]: { ...state[bucket], [id]: value },
    at: { ...state.at, [keyOf(bucket, id)]: now },
    updatedAt: now,
  };
}

/** Mark an entry as not uploaded yet. */
export const markDirty = (meta, bucket, id) => ({ ...meta, dirty: { ...meta.dirty, [keyOf(bucket, id)]: true } });

/**
 * Upload dirty entries. If `push(state, keys)` throws, they stay dirty for a retry.
 * @returns {{ meta, error? }}
 */
export async function flush({ state, meta, push }) {
  const keys = Object.keys(meta.dirty);
  if (!keys.length) return { meta };
  try {
    await push(state, keys);
  } catch (error) {
    return { meta, error };
  }
  const dirty = { ...meta.dirty };
  for (const k of keys) delete dirty[k];
  return { meta: { ...meta, dirty } };
}

/**
 * Sync with account `uid`. `pull(cursor)` → `{ state, cursor }` (cursor null = pull all).
 * @returns {{ state, meta, error? }}
 */
export async function sync({ uid, state, meta, pull, push }) {
  const fresh = meta.owner !== uid || !meta.cursor;
  const base = fresh ? { ...EMPTY_META, owner: uid } : meta;

  let pulled;
  try {
    pulled = await pull(fresh ? null : meta.cursor);
  } catch (error) {
    return { state, meta, error }; // read failed: do not overwrite the cloud
  }

  const merged = mergeDay(state, pulled.state || EMPTY);
  const candidates = fresh ? allKeys(merged) : Object.keys(base.dirty);
  const keys = planPush(merged, pulled.state || EMPTY, candidates);

  let error;
  if (keys.length) {
    try {
      await push(merged, keys);
    } catch (e) {
      error = e;
    }
  }
  // A failed write keeps those entries dirty; the cursor still advances, the pull is already merged.
  const dirty = error ? Object.fromEntries(keys.map((k) => [k, true])) : {};
  return { state: merged, meta: { owner: uid, cursor: pulled.cursor || base.cursor, dirty }, error };
}
