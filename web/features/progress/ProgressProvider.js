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
import { EMPTY, mergeDay } from '@road-to-toeic/shared/progress/merge.js';
import { useAuth } from '@/features/auth/AuthProvider';
import { pullProgress, pushProgress } from '@/adapters/resources/progress';
import { EMPTY_META, flush, markDirty, setEntry, sync } from './engine';
import { claimLocalStore, readMeta, readProgress, writeMeta, writeProgress } from './localStore';
import { progressActions } from './progressActions';

const FLUSH_DELAY = 1200; // batch consecutive changes into one write
const RESYNC_AFTER = 5 * 60 * 1000; // returning to the tab after this long pulls changes from other devices

const ProgressContext = createContext(null);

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

  const flushNow = useCallback(async () => {
    clearTimeout(timerRef.current);
    if (!online) return;
    const before = metaRef.current.dirty;
    const r = await flush({ state: stateRef.current, meta: metaRef.current, push: pushProgress });
    commitMeta({ ...r.meta, dirty: { ...r.meta.dirty, ...addedSince(before, metaRef.current) } }); // keep items edited while the write was in flight
    if (r.error) console.warn('[progress] không ghi được lên Firestore:', r.error.message);
  }, [online, commitMeta]);

  // On user change (sign in / sign out / expired session): reload the local store, then sync with the account.
  useEffect(() => {
    if (!authReady) return undefined;
    clearTimeout(timerRef.current);

    claimLocalStore(uid, anonymous);
    stateRef.current = readProgress();
    metaRef.current = readMeta();
    setProgress(stateRef.current);
    setReady(true);
    setSynced(false);
    if (!online) return undefined;

    let alive = true;
    const run = async () => {
      setSyncing(true);
      const before = metaRef.current.dirty;
      const r = await sync({ uid, state: stateRef.current, meta: metaRef.current, pull: pullProgress, push: pushProgress });
      if (!alive) return;
      if (r.error) console.warn('[progress] đồng bộ chưa trọn vẹn:', r.error.message);
      // The learner may have edited during the sync: merge, and keep the new edits dirty.
      commit(mergeDay(stateRef.current, r.state));
      const editedMeanwhile = addedSince(before, metaRef.current);
      commitMeta({ ...r.meta, dirty: { ...r.meta.dirty, ...editedMeanwhile } });
      lastSyncRef.current = Date.now();
      setSyncing(false);
      setSynced(!r.error);
      if (Object.keys(editedMeanwhile).length) flushNow();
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
  }, [authReady, uid, anonymous, online, commit, commitMeta, flushNow]);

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

  const actions = useMemo(() => progressActions(update, () => stateRef.current), [update]);
  const value = useMemo(
    () => ({ progress, ready, synced, syncing, cloud: online, ...actions }),
    [progress, ready, synced, syncing, online, actions],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress phải nằm trong <ProgressProvider>');
  return ctx;
}

const blank = () => ({ ...EMPTY, updatedAt: '' });

/** The items marked dirty since `before` (an earlier `meta.dirty`): edits made while a write or sync was in flight. */
const addedSince = (before, meta) => Object.fromEntries(Object.keys(meta.dirty).filter((key) => !(key in before)).map((key) => [key, true]));
