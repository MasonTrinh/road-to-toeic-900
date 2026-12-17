'use client';

// The learner's progress store: ONE for the whole app (like AuthProvider).
//
// Why a provider and not per-screen state: progress is one flat store keyed by item id, not by
// lesson. Home, vocabulary, listening and leaderboard all read the same store, and cloud sync
// runs EXACTLY ONCE instead of racing between ten lesson rows on the home page.
//
// Two layers, on purpose:
//   localStorage  written and read at once, works offline              → what the UI renders
//   Firestore     background sync, so progress survives a new device   → only with Google sign-in
// Guests are local only; after sign-in their progress is pushed to the account (see engine.js).

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/features/auth/AuthProvider';
import { pullProgress, pushProgress } from '@/services/progressService';
import { EMPTY_META, flush, markDirty, setEntry, sync } from './engine';
import { clearLocal, readMeta, readOwner, readProgress, writeMeta, writeOwner, writeProgress } from './localStore';
import { EMPTY, mergeDay } from '@road-to-toeic/shared/progress/merge.js';

const FLUSH_DELAY = 1200; // batch consecutive changes into one write
const RESYNC_AFTER = 5 * 60 * 1000; // returning to the tab after this long pulls changes from other devices

const ProgressContext = createContext(null);
const blank = () => ({ ...EMPTY, updatedAt: '' });

export function ProgressProvider({ children }) {
  const { uid, anonymous, cloud, ready: authReady } = useAuth();
  const online = Boolean(cloud && uid && !anonymous);

  // Do not read localStorage on first render: server and client must match.
  const [progress, setProgress] = useState(blank);
  const [ready, setReady] = useState(false);
  const [synced, setSynced] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const stateRef = useRef(progress);
  const metaRef = useRef(EMPTY_META);
  const timerRef = useRef(null);
  const lastSyncRef = useRef(0);

  const commit = useCallback((next) => {
    stateRef.current = next;
    setProgress(next);
    writeProgress(next);
  }, []);
  const commitMeta = useCallback((meta) => {
    metaRef.current = meta;
    writeMeta(meta);
  }, []);

  const push = useCallback((state, keys) => pushProgress(uid, state, keys), [uid]);

  const flushNow = useCallback(async () => {
    clearTimeout(timerRef.current);
    if (!online) return;
    const before = metaRef.current.dirty;
    const r = await flush({ state: stateRef.current, meta: metaRef.current, push });
    // Keep items edited while the write was in flight.
    const added = Object.fromEntries(Object.keys(metaRef.current.dirty).filter((k) => !(k in before)).map((k) => [k, true]));
    commitMeta({ ...r.meta, dirty: { ...r.meta.dirty, ...added } });
    if (r.error) console.warn('[progress] không ghi được lên Firestore:', r.error.message);
  }, [online, push, commitMeta]);

  // On user change (sign in / sign out / expired session): reload the local store, then sync with the account.
  useEffect(() => {
    if (!authReady) return undefined;
    clearTimeout(timerRef.current);

    // A local copy owned by ANOTHER account is deleted so it cannot leak to this one. Guests have no owner.
    if (!anonymous) {
      const owner = readOwner();
      if (owner && owner !== uid) clearLocal();
      writeOwner(uid);
    }
    stateRef.current = readProgress();
    metaRef.current = readMeta();
    setProgress(stateRef.current);
    setReady(true);
    setSynced(false);
    if (!online) return undefined;

    let alive = true;
    const run = async () => {
      setSyncing(true);
      const startDirty = { ...metaRef.current.dirty };
      const r = await sync({
        uid,
        state: stateRef.current,
        meta: metaRef.current,
        pull: (cursor) => pullProgress(uid, cursor),
        push,
      });
      if (!alive) return;
      if (r.error) console.warn('[progress] đồng bộ chưa trọn vẹn:', r.error.message);
      // The learner may have edited during the sync: merge, and keep the new edits dirty.
      commit(mergeDay(stateRef.current, r.state));
      const newlyDirty = Object.fromEntries(Object.keys(metaRef.current.dirty).filter((k) => !(k in startDirty)).map((k) => [k, true]));
      commitMeta({ ...r.meta, dirty: { ...r.meta.dirty, ...newlyDirty } });
      lastSyncRef.current = Date.now();
      setSyncing(false);
      setSynced(!r.error);
      if (Object.keys(newlyDirty).length) flushNow();
    };
    run();

    // Leaving the tab or back online: write what is pending. Back on the tab after a while: sync again.
    const onVisible = () => {
      if (document.visibilityState === 'hidden') { flushNow(); return; }
      if (Date.now() - lastSyncRef.current > RESYNC_AFTER) run();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', flushNow);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', flushNow);
    };
  }, [authReady, uid, anonymous, online, push, commit, commitMeta, flushNow]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  /** Edits one or more items at once: [[bucket, id, value], …]. */
  const update = useCallback(
    (entries) => {
      const now = new Date().toISOString();
      let next = stateRef.current;
      let meta = metaRef.current;
      for (const [bucket, id, value] of entries) {
        next = setEntry(next, bucket, id, value, now);
        if (online) meta = markDirty(meta, bucket, id);
      }
      commit(next);
      if (online) {
        commitMeta(meta);
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(flushNow, FLUSH_DELAY);
      }
    },
    [online, commit, commitMeta, flushNow],
  );

  const api = useMemo(
    () => ({
      progress,
      ready,
      synced,
      syncing,
      cloud: online,

      setVocab: (id, status) => update([['vocab', id, status]]),

      /**
       * Stars a word: "I know the meaning but keep forgetting the spelling".
       * Deliberately SEPARATE from vocab known/unknown: a word marked "known" leaves the deck
       * but may still need its spelling reviewed. Two different things, so two fields.
       */
      setStar: (id, on) => update([['star', id, Boolean(on)]]),

      /** Saves a word the learner looked up; `null` deletes it (tombstone, like other items). */
      saveWord: (id, entry) => update([['word', id, entry]]),

      /**
       * Restarts learning for `ids`. Writes `null` per id instead of deleting: a deleted key would
       * come back on the next merge with the cloud; `null` is a tombstone that overrides the old value.
       * Stars are NOT touched.
       */
      resetVocab: (ids) => update(ids.map((id) => ['vocab', id, null])),

      /** Records one answer to a listening / exercise question. `tries` accumulates. */
      answer: (id, picked, correct) => {
        const tries = (stateRef.current.listen[id]?.tries || 0) + 1;
        update([['listen', id, { picked, correct, tries }]]);
      },

      /** Saves the dictation lines, by question id. */
      setDictation: (id, lines) => update([['dictation', id, lines]]),

      /** Saves ONE submitted exam attempt. The key is its submit time, so a new one never overwrites an old one. */
      saveAttempt: (attempt) => update([['exams', attempt.id, attempt]]),
    }),
    [progress, ready, synced, syncing, online, update],
  );

  return <ProgressContext.Provider value={api}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress phải nằm trong <ProgressProvider>');
  return ctx;
}
