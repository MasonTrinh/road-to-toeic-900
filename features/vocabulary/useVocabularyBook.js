'use client';

// The CROSS-LESSON word book: starred words, words to review, saved words, or all words of a Phase.
//
// Does not load lesson content. Progress is already in the shared store (features/progress), so it only needs:
//   - meta/vocabulary-phase: which word belongs to which Phase (one small doc) → which Phases to load;
//   - meta/vocabulary-{phase}: the word index of a Phase, one read per Phase that has wanted words.

import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchDayIndex } from '@/features/lesson/api';
import { phaseOf } from '@/features/lesson/phases';
import { useProgress } from '@/features/progress/ProgressProvider';
import { getVocabularyIndex, getVocabularyPhases } from '@/services/vocabularyIndexService';

export const STARRED = 'starred';
export const REVIEW = 'review';
export const MINE = 'mine';

const byDayThenNo = (a, b) => (a.day === b.day ? a.no - b.no : String(a.day).localeCompare(String(b.day), undefined, { numeric: true }));

/** Saved words, newest first, shaped like a lesson word. */
function ownWords(progress) {
  return Object.entries(progress.word || {})
    .filter(([, entry]) => entry)
    .sort(([, a], [, b]) => b.createdAt.localeCompare(a.createdAt))
    .map(([id, entry], i) => ({ ...entry, id, no: i + 1, day: 'mine', image: null, own: true }));
}

export function useVocabularyBook(source) {
  const { progress, ready, synced, cloud, setStar, setVocab, saveWord } = useProgress();
  const [state, setState] = useState({ ready: false, error: null, words: [], phases: [] });

  // Signed in: wait for cloud progress (a new machine has none yet); guests use the local copy.
  const waiting = !ready || (cloud && !synced);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // The list is fixed when the source is picked and does NOT follow star clicks: unstarring a word keeps it on screen.
  useEffect(() => {
    if (waiting) return undefined;
    let alive = true;
    setState((s) => ({ ...s, ready: false, error: null }));

    (async () => {
      try {
        const days = await fetchDayIndex();
        const phases = [...new Set(days.map(phaseOf))].sort((a, b) => a - b);
        const p = progressRef.current;

        const own = ownWords(p);

        let wanted;
        let keep;
        let extra = [];
        if (source === MINE) {
          wanted = [];
          keep = () => true;
        } else if (source === STARRED || source === REVIEW) {
          const ids = Object.keys(source === STARRED ? p.star : p.vocab).filter((id) => (source === STARRED ? p.star[id] === true : p.vocab[id] === 'unknown'));
          const phaseOfWord = ids.length ? await getVocabularyPhases() : {};
          wanted = [...new Set(ids.map((id) => phaseOfWord[id]).filter(Boolean))];
          const set = new Set(ids);
          keep = (w) => set.has(w.id);
          extra = own.filter((w) => set.has(w.id));
        } else {
          wanted = [source];
          keep = () => true;
        }

        const lists = await Promise.all(wanted.map((phase) => getVocabularyIndex(phase)));
        if (!alive) return;
        setState({ ready: true, error: null, words: [...extra, ...lists.flat().filter(keep).sort(byDayThenNo)], phases });
      } catch (e) {
        if (alive) setState((s) => ({ ...s, ready: true, error: e.message || 'error' }));
      }
    })();

    return () => { alive = false; };
  }, [source, waiting]);

  // Saved words are read straight from progress, so delete, undo and new saves show at once.
  const words = useMemo(
    () => (source === MINE ? ownWords(progress) : state.words.filter((w) => !w.own || progress.word[w.id])),
    [source, state.words, progress],
  );

  return useMemo(() => ({ ...state, words, ready: state.ready && !waiting, progress, setStar, setVocab, saveWord }), [state, words, waiting, progress, setStar, setVocab, saveWord]);
}
