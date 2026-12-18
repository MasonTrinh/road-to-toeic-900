// Saved words ("My words") and the vocabulary tabs. Pure: no React, no `@/` imports, so Node tests can load it.

export const STARRED = 'starred';
export const REVIEW = 'review';
export const MINE = 'mine';

/** Saved words, newest first, shaped like a lesson word. */
export function ownWords(progress) {
  return Object.entries(progress.word || {})
    .filter(([, entry]) => entry)
    .sort(([, a], [, b]) => b.createdAt.localeCompare(a.createdAt))
    .map(([id, entry], i) => ({ ...entry, id, no: i + 1, day: 'mine', image: null, own: true }));
}

/** The tab named by the `?source=` value; an unknown or missing value opens ★ Starred. */
export function tabFromSource(source, phases) {
  if ([MINE, REVIEW, STARRED].includes(source)) return source;
  return phases.find((phase) => String(phase) === source) ?? STARRED;
}

/** The one sentence of a saved context that holds the word; the first sentence when none does. */
export function contextSentence(context, word) {
  const clean = String(context || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).map((s) => s.replace(/^["“”'\s]+|["“”'\s]+$/g, '')).filter(Boolean);
  const needle = String(word || '').toLowerCase();
  return sentences.find((s) => needle && s.toLowerCase().includes(needle)) ?? sentences[0] ?? '';
}
