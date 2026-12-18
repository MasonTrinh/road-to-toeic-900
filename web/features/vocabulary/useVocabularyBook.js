'use client';

// The CROSS-LESSON word book. Each tab loads only its own data, and the server assembles nothing:
//   - Starred: the star ids come from the learner's progress; the API returns those words by id;
//   - All: the `vocabulary` collection, one page after another (loadMore asks for the next page);
//   - My words: read straight from progress, no request.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useProgress } from '@/features/progress/ProgressProvider';
import { getVocabularyByIds, getVocabularyPage } from '@/services/vocabularyService';
import { ALL, MINE, STARRED, ownWords } from './savedWords';

export function useVocabularyBook(source) {
  const { progress, ready, synced, cloud, setStar, setVocab, saveWord } = useProgress();
  const [state, setState] = useState({ ready: false, error: null, words: [], next: null, loadingMore: false });

  // Signed in: wait for cloud progress (a new machine has none yet); guests use the local copy.
  const waiting = !ready || (cloud && !synced);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // The list is fixed when the source is picked and does NOT follow star clicks: unstarring a word keeps it on screen.
  useEffect(() => {
    if (waiting) return undefined;
    let alive = true;
    setState({ ready: false, error: null, words: [], next: null, loadingMore: false });

    (async () => {
      try {
        let words = [];
        let next = null;
        if (source === STARRED) {
          const p = progressRef.current;
          const ids = Object.keys(p.star).filter((id) => p.star[id] === true);
          const own = ownWords(p).filter((w) => p.star[w.id] === true);
          const ownIds = new Set(own.map((w) => w.id));
          words = [...own, ...(await getVocabularyByIds(ids.filter((id) => !ownIds.has(id))))];
        } else if (source === ALL) {
          ({ words, next } = await getVocabularyPage());
        }
        if (alive) setState({ ready: true, error: null, words, next, loadingMore: false });
      } catch (e) {
        if (alive) setState((s) => ({ ...s, ready: true, error: e.message || 'error' }));
      }
    })();

    return () => { alive = false; };
  }, [source, waiting]);

  // All tab: the next page, appended to what is already shown.
  const loadMore = useCallback(async () => {
    if (!state.next || state.loadingMore) return;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const page = await getVocabularyPage(state.next);
      setState((s) => ({ ...s, words: [...s.words, ...page.words], next: page.next, loadingMore: false }));
    } catch (e) {
      setState((s) => ({ ...s, loadingMore: false })); // the button stays, so the learner can retry
    }
  }, [state.next, state.loadingMore]);

  // Saved words are read straight from progress, so delete, undo and new saves show at once.
  const words = useMemo(
    () => (source === MINE ? ownWords(progress) : state.words.filter((w) => !w.own || progress.word[w.id])),
    [source, state.words, progress],
  );

  return useMemo(
    () => ({ ...state, words, ready: state.ready && !waiting, hasMore: Boolean(state.next), loadMore, progress, setStar, setVocab, saveWord }),
    [state, words, waiting, loadMore, progress, setStar, setVocab, saveWord],
  );
}
