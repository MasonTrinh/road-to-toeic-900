// Filtering and search for the vocabulary table. Pure functions, so rules change without touching screens.

import { includesNorm, norm } from '@/shared/lib/text/matchText';

// 'star' is deliberately outside the to-learn / known axis: starred words are often
// ones ALREADY marked "known" (meaning remembered, spelling still shaky).
export const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unknown', label: 'To learn' },
  { key: 'known', label: 'Known' },
  { key: 'star', label: '★ Starred' },
];

export const isKnown = (vocabState, id) => vocabState[id] === 'known';

/** Words still to learn: the card deck, and the list copied out to generate more quiz questions. */
export const notKnownYet = (vocabulary, vocabState) =>
  vocabulary.filter((v) => !isKnown(vocabState, v.id));

/** Search by word, meaning or IPA: "keyboard" and "kiː" both work. */
function matchesQuery(word, query) {
  if (!norm(query)) return true;
  return (
    includesNorm(word.word, query) ||
    includesNorm(word.meaningVi, query) ||
    includesNorm(word.ipa.uk || '', query) ||
    includesNorm(word.ipa.us || '', query)
  );
}

function matchesFilter(word, filter, vocabState, starState) {
  if (filter === 'all') return true;
  if (filter === 'star') return Boolean(starState[word.id]);
  return filter === (isKnown(vocabState, word.id) ? 'known' : 'unknown');
}

export function filterVocabulary(vocabulary, { vocabState, starState, query, filter }) {
  return vocabulary.filter(
    (v) => matchesFilter(v, filter, vocabState, starState) && matchesQuery(v, query),
  );
}

export const countStarred = (vocabulary, starState) =>
  vocabulary.filter((v) => starState[v.id]).length;
