// Saved words ("My words") and the vocabulary tabs. Pure: no React, no `@/` imports, so Node tests can load it.

export const STARRED = 'starred';
export const ALL = 'all';
export const MINE = 'mine';

/** Saved words, newest first, shaped like a lesson word. */
export function ownWords(progress) {
  return Object.entries(progress.word || {})
    .filter(([, entry]) => entry)
    .sort(([, a], [, b]) => b.createdAt.localeCompare(a.createdAt))
    .map(([id, entry], i) => ({ ...entry, id, no: i + 1, day: 'mine', image: null, own: true }));
}

/**
 * The ★ Starred list in the order it is shown: starred saved words first (`{ word }`, whole, from progress),
 * then starred lesson words (`{ id }`, read from the API page by page).
 */
export function starredList(progress) {
  const own = ownWords(progress).filter((word) => progress.star[word.id] === true);
  const ownIds = new Set(own.map((word) => word.id));
  const lessonIds = Object.keys(progress.star).filter((id) => progress.star[id] === true && !ownIds.has(id));
  return [...own.map((word) => ({ word })), ...lessonIds.map((id) => ({ id }))];
}

/** The items of page `page` (from 0) when `pageSize` items fit on a page. */
export function pageOf(items, page, pageSize) {
  return items.slice(page * pageSize, (page + 1) * pageSize);
}

/** How many lesson words there are, from the lesson list's counts (no word is read). */
export function lessonWordCount(days) {
  return days.reduce((sum, day) => sum + (day.counts?.vocabulary || 0), 0);
}

/** The tab named by the `?source=` value; an unknown or missing value opens ★ Starred. */
export function tabFromSource(source) {
  return [MINE, ALL, STARRED].includes(source) ? source : STARRED;
}

/** The one sentence of a saved context that holds the word; the first sentence when none does. */
export function contextSentence(context, word) {
  const clean = String(context || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).map((s) => s.replace(/^["“”'\s]+|["“”'\s]+$/g, '')).filter(Boolean);
  const needle = String(word || '').toLowerCase();
  return sentences.find((s) => needle && s.toLowerCase().includes(needle)) ?? sentences[0] ?? '';
}
