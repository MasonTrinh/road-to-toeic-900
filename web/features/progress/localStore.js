'use client';

// LOCAL progress store (localStorage). No network.
//
// ONE flat store per learner (keyed by item id, not by lesson), see merge.js, plus the
// sync `meta` (account, cloud cursor, entries not uploaded), see engine.js.
//
// The OWNER (uid) is recorded too. Without it two Google accounts sharing one
// browser would swallow each other's progress.

import { EMPTY, mergeDay } from '@road-to-toeic/shared/progress/merge.js';
import { EMPTY_META } from './engine';

export const KEY = 'toeic900:progress';
export const META_KEY = 'toeic900:sync';
export const OWNER_KEY = 'toeic900:owner';
const LEGACY_KEY = 'toeic900'; // old format: { "day-1": {...}, "day-2": {...} }, one store per lesson

const read = (key) => {
  try {
    return JSON.parse(window.localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};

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
  if (typeof window === 'undefined') return { ...EMPTY, updatedAt: '' };
  const current = read(KEY);
  if (current) return { ...EMPTY, ...current };
  const legacy = read(LEGACY_KEY);
  if (legacy && typeof legacy === 'object') {
    const state = fromLegacy(legacy);
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return state;
  }
  return { ...EMPTY, updatedAt: '' };
}

export function writeProgress(state) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KEY, JSON.stringify(state));
}

export function readMeta() {
  if (typeof window === 'undefined') return { ...EMPTY_META };
  return { ...EMPTY_META, ...(read(META_KEY) || {}) };
}

export function writeMeta(meta) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(META_KEY, JSON.stringify(meta));
}

export function readOwner() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(OWNER_KEY);
}

export function writeOwner(uid) {
  if (typeof window === 'undefined') return;
  if (uid) window.localStorage.setItem(OWNER_KEY, uid);
  else window.localStorage.removeItem(OWNER_KEY);
}

export function clearLocal() {
  if (typeof window === 'undefined') return;
  for (const key of [KEY, META_KEY, OWNER_KEY, LEGACY_KEY]) window.localStorage.removeItem(key);
}
