'use client';

// LOCAL progress store (localStorage). No network.
//
// ONE flat store per learner (keyed by item id, not by lesson), see merge.js, plus the
// sync `meta` (account, cloud cursor, entries not uploaded), see engine.js.
//
// The OWNER (uid) is recorded too. Without it two Google accounts sharing one
// browser would swallow each other's progress.

import { EMPTY, mergeDay } from '@road-to-toeic/shared/progress/merge.js';
import { loadJson, loadText, removeKey, saveJson, saveText } from '@/shared/lib/storage/browserStorage';
import { STORAGE_KEYS } from '@/shared/lib/storage/storageKeys';
import { EMPTY_META } from './engine';

// Failing to store (disk full, private mode) is logged and the app keeps the progress in memory: the next
// successful write, or the cloud copy of a signed-in learner, catches up.
const { progress: KEY, progressSync: META_KEY, progressOwner: OWNER_KEY, progressLegacy: LEGACY_KEY } = STORAGE_KEYS;

/** Merge the old per-lesson stores into one flat store. Each entry takes its lesson's stamp. */
function fromLegacy(all) {
  let state = { ...EMPTY, updatedAt: '' };
  for (const day of Object.values(all || {})) {
    const at = {};
    for (const bucket of ['vocab', 'star', 'listen', 'dictation', 'exams']) {
      for (const id of Object.keys(day[bucket] || {})) at[`${bucket}/${id}`] = day.updatedAt || '';
    }
    state = mergeDay(state, { ...EMPTY, ...day, at });
  }
  return state;
}

export function readProgress() {
  const current = loadJson(KEY);
  if (current) return { ...EMPTY, ...current };
  const legacy = loadJson(LEGACY_KEY); // old format: { "day-1": {...}, "day-2": {...} }, one store per lesson
  if (legacy && typeof legacy === 'object') {
    const state = fromLegacy(legacy);
    saveJson(KEY, state);
    return state;
  }
  return { ...EMPTY, updatedAt: '' };
}

export const writeProgress = (state) => saveJson(KEY, state);

export const readMeta = () => ({ ...EMPTY_META, ...loadJson(META_KEY, {}) });

export const writeMeta = (meta) => saveJson(META_KEY, meta);

export const readOwner = () => loadText(OWNER_KEY);

export function writeOwner(uid) {
  if (uid) saveText(OWNER_KEY, uid);
  else removeKey(OWNER_KEY);
}

export function clearLocal() {
  for (const key of [KEY, META_KEY, OWNER_KEY, LEGACY_KEY]) removeKey(key);
}

/** A local copy owned by ANOTHER account is deleted so it cannot leak to this one; then `uid` becomes the owner. Guests have no owner. */
export function claimLocalStore(uid, anonymous) {
  if (anonymous) return;
  const owner = readOwner();
  if (owner && owner !== uid) clearLocal();
  writeOwner(uid);
}
