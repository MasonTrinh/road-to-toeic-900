import { useCallback, useMemo, useState } from 'react';
import { EMAIL_WORDS, NEWS_WORDS } from '../rules/sampleContent';
import { tellChick } from './chickEvents';

/**
 * What the visitor did on the page. It lives in this page only: nothing here is written to a learner's progress.
 * @returns {{saved: string[], save: Function, unsave: Function, words: object[], vocab: object, setVocab: Function, done: object, finish: Function}}
 *   Saved sample ids and how to change them, the deck (newest saved first), word statuses, and the stops tried.
 */
export function useSampleLearning() {
  const [saved, setSaved] = useState([]);
  const [vocab, setVocabState] = useState({});
  const [done, setDone] = useState({});

  const words = useMemo(() => {
    const deck = [...EMAIL_WORDS, ...NEWS_WORDS.filter((entry) => saved.includes(entry.id))];
    return deck.sort((first, second) => saved.indexOf(second.id) - saved.indexOf(first.id));
  }, [saved]);

  const save = useCallback((id) => setSaved((before) => (before.includes(id) ? before : [...before, id])), []);
  const unsave = useCallback((id) => setSaved((before) => before.filter((item) => item !== id)), []);
  const setVocab = useCallback((id, status) => setVocabState((before) => ({ ...before, [id]: status })), []);
  /**
   * Ticks a stop. The chick cheers unless the answer was wrong (it has already reacted to that).
   * @param {number} stop - Its number on the road.
   * @param {boolean} [isRight] - Whether to cheer.
   * @returns {void}
   */
  const finish = useCallback((stop, isRight = true) => {
    if (isRight) tellChick('cheer');
    setDone((before) => ({ ...before, [stop]: true }));
  }, []);

  return { saved, save, unsave, words, vocab, setVocab, done, finish };
}
