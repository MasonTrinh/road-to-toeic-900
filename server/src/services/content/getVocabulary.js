// Vocabulary words for the vocabulary page and word lookup. Only the fields those screens use leave the server.

import { VOCABULARY_PAGE_SIZE } from '../../rules/content.rules.js';

const shape = (w) => ({ id: w.id, word: w.word, pos: w.pos ?? null, ipa: w.ipa ?? {}, meaningVi: w.meaningVi ?? null, voice: w.voice ?? null });

/** A page of words and `next`: the id to ask for after this page, or null when this was the last one. */
export async function getVocabularyPage({ contentRepository }, { limit = VOCABULARY_PAGE_SIZE, after }) {
  const words = await contentRepository.vocabularyAfter(limit, after);
  return { words: words.map(shape), next: words.length === limit ? words[words.length - 1].id : null };
}

export async function getVocabularyByIds({ contentRepository }, ids) {
  return (await contentRepository.vocabularyByIds(ids)).map(shape);
}

/** The lesson word spelled like `text`, in any of the usual letter cases; null if none. */
export async function findVocabularyWord({ contentRepository }, text) {
  const lower = text.toLowerCase();
  const word = await contentRepository.vocabularyByText([...new Set([text, lower, lower[0].toUpperCase() + lower.slice(1)])]);
  return word ? shape(word) : null;
}
