'use client';

// The CROSS-LESSON word book. Each tab loads only its own data, and the server assembles nothing:
//   - Starred: the star ids come from the learner's progress; the API returns those words by id;
//   - All: the `vocabulary` collection, one page after another (loadMore asks for the next page);
//   - My words: read straight from progress, no request.

import { useMemo, useRef } from 'react';
import { usePagedResource } from '@/adapters/hooks/usePagedResource';
import { useProgress } from '@/features/progress/ProgressProvider';
import { getVocabularyByIds, getVocabularyPage } from '@/adapters/resources/vocabulary';
import { ALL, MINE, STARRED, ownWords } from './rules/savedWords';

/**
 * `{ ready, error, words, hasMore, loadMore, loadingMore, loadMoreError, reload, progress, setStar, setVocab, saveWord }`.
 * `error` is an ApiError from the first read (show it with an ErrorScreen); `loadMoreError` is one from a later page.
 */
export function useVocabularyBook(source) {
  const { progress, ready, synced, cloud, setStar, setVocab, saveWord } = useProgress();

  // Signed in: wait for cloud progress (a new machine has none yet); guests use the local copy.
  const waiting = !ready || (cloud && !synced);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // The list is fixed when the source is picked and does NOT follow star clicks: unstarring a word keeps it on screen.
  const page = usePagedResource(async (after) => {
    if (source === STARRED) {
      const p = progressRef.current;
      const ids = Object.keys(p.star).filter((id) => p.star[id] === true);
      const own = ownWords(p).filter((w) => p.star[w.id] === true);
      const ownIds = new Set(own.map((w) => w.id));
      return { items: [...own, ...(await getVocabularyByIds(ids.filter((id) => !ownIds.has(id))))], next: null };
    }
    if (source === ALL) {
      const { words, next } = await getVocabularyPage(after);
      return { items: words, next };
    }
    return { items: [], next: null }; // MINE: read straight from progress below, no request
  }, [source], { enabled: !waiting });

  // Saved words are read straight from progress, so delete, undo and new saves show at once.
  const words = useMemo(
    () => (source === MINE ? ownWords(progress) : page.items.filter((w) => !w.own || progress.word[w.id])),
    [source, page.items, progress],
  );

  return useMemo(
    () => ({
      ready: !waiting && !page.loading,
      error: page.error,
      words,
      hasMore: page.hasMore,
      loadMore: page.loadMore,
      loadingMore: page.loadingMore,
      loadMoreError: page.moreError,
      reload: page.reload,
      progress, setStar, setVocab, saveWord,
    }),
    [waiting, page, words, progress, setStar, setVocab, saveWord],
  );
}
