'use client';

// The CROSS-LESSON word book. Each screen page reads only its own words, and the server assembles nothing:
//   - Starred: the star ids come from the learner's progress; the API returns one page of those words by id;
//   - All: the `vocabulary` collection, one page by position (`after` = last id of the page before);
//   - My words: read straight from progress, no request.
// The page count is known without reading words: starred ids from progress, lesson words from the lesson list.
// Search and games need every word of the tab, so `wholeList` reads them all.

import { useMemo, useRef } from 'react';
import { useResource } from '@/adapters/hooks/useResource';
import { getAllVocabulary, getVocabularyByIds, getVocabularyPage } from '@/adapters/resources/vocabulary';
import { useDayIndex } from '@/features/lesson/state/useDayIndex';
import { useProgress } from '@/features/progress/ProgressProvider';
import { ALL, MINE, STARRED, lessonWordCount, ownWords, pageOf, starredList } from './rules/savedWords';

/**
 * The words of one vocabulary tab, read one screen page at a time (or whole for search and games).
 * @param {'starred' | 'all' | 'mine'} source - the tab (STARRED, ALL, MINE)
 * @param {{ page: number, pageSize: number, wholeList: boolean }} view - the page shown (from 0), words per page, and
 *   whether the screen needs every word of the tab instead (searching or playing)
 * @returns {{ ready: boolean, error: Error | null, reload: () => void, words: object[], total: number, progress: object,
 *   setStar: Function, setVocab: Function, saveWord: Function }} Starred and All: `words` is that page (or every
 *   word with `wholeList`) and `total` the tab's word count. My words: every saved word and its count.
 *   `error` is an ApiError (show it with InlineError and `reload`)
 */
export function useVocabularyBook(source, { page, pageSize, wholeList }) {
  const { progress, ready, synced, cloud, setStar, setVocab, saveWord } = useProgress();
  const dayIndex = useDayIndex();

  // Signed in: wait for cloud progress (a new machine has none yet); guests use the local copy.
  const waiting = !ready || (cloud && !synced);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // The list is fixed when the source is picked and does NOT follow star clicks: unstarring a word keeps it on screen.
  const starred = useMemo(() => (waiting ? [] : starredList(progressRef.current)), [source, waiting]);

  // All: page N starts after the last id of page N-1, remembered when that page arrived (pages go one step at a time).
  const afterIdOfPage = useRef(new Map());

  const loaded = useResource(
    async () => {
      if (source === STARRED) return readStarredWords(wholeList ? starred : pageOf(starred, page, pageSize));
      if (wholeList) return getAllVocabulary();
      const { words, next } = await getVocabularyPage(afterIdOfPage.current.get(`${pageSize}/${page}`), pageSize);
      if (next) afterIdOfPage.current.set(`${pageSize}/${page + 1}`, next);
      return words;
    },
    [source, wholeList ? 'whole' : `${pageSize}/${page}`],
    { enabled: !waiting && source !== MINE },
  );

  const own = useMemo(() => ownWords(progress), [progress]);
  // Saved words are read straight from progress, so delete, undo and new saves show at once.
  const words = useMemo(
    () => (source === MINE ? own : (loaded.data || []).filter((word) => !word.own || progress.word[word.id])),
    [source, own, loaded.data, progress],
  );
  const total = source === STARRED ? starred.length : source === ALL ? lessonWordCount(dayIndex.days) : own.length;
  const countLoading = source === ALL && dayIndex.loading;

  return useMemo(
    () => ({
      ready: !waiting && !loaded.loading && !countLoading,
      error: loaded.error || (source === ALL ? dayIndex.error : null),
      reload: () => {
        loaded.reload();
        if (dayIndex.error) dayIndex.reload();
      },
      words,
      total,
      progress, setStar, setVocab, saveWord,
    }),
    [waiting, loaded, countLoading, source, dayIndex, words, total, progress, setStar, setVocab, saveWord],
  );
}

/**
 * Starred entries → words, in the same order: saved words as they are, lesson words read by id.
 * @param {({ word: object } | { id: string })[]} entries - a page of starredList, or all of it
 * @returns {Promise<object[]>} the words; a lesson word that no longer exists is left out. Throws ApiError
 */
async function readStarredWords(entries) {
  const lessonWords = await getVocabularyByIds(entries.filter((entry) => entry.id).map((entry) => entry.id));
  const lessonWordById = new Map(lessonWords.map((word) => [word.id, word]));
  return entries.map((entry) => entry.word || lessonWordById.get(entry.id)).filter(Boolean);
}
