'use client';

// Vocabulary words through the API, each answer holding only what the screens need.
// The vocabulary page reads them in three ways: one page after another (All), by id (Starred),
// and by text (word lookup). Nothing here assembles a whole list on the server.

import { api, isApiConfigured } from './apiClient';

const IDS_PER_REQUEST = 50; // the server's limit for /vocabulary/by-ids

/** One page of words in id order: `{ words, next }`. Pass the previous `next` as `after`; `next` is null at the end. */
export async function getVocabularyPage(after) {
  if (!isApiConfigured) return { words: [], next: null };
  return api(after ? `/vocabulary?after=${encodeURIComponent(after)}` : '/vocabulary');
}

/** The words with these ids (those that exist), read in chunks. */
export async function getVocabularyByIds(ids) {
  if (!isApiConfigured || !ids.length) return [];
  const chunks = [];
  for (let i = 0; i < ids.length; i += IDS_PER_REQUEST) chunks.push(ids.slice(i, i + IDS_PER_REQUEST));
  const answers = await Promise.all(chunks.map((chunk) => api(`/vocabulary/by-ids?${chunk.map((id) => `ids=${encodeURIComponent(id)}`).join('&')}`)));
  return answers.flatMap((answer) => answer.words);
}

/** The lesson word spelled like `text`, or null. */
export async function findLessonWord(text) {
  if (!isApiConfigured) return null;
  return (await api(`/vocabulary/find?text=${encodeURIComponent(text)}`)).word;
}
