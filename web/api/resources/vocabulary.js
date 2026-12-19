'use client';

// Vocabulary words through the API, each answer holding only what the screens need.
// The vocabulary page reads them in three ways: one page after another (All), by id (Starred),
// and by text (word lookup). Nothing here assembles a whole list on the server. Every function throws ApiError.

import { api } from '../client';
import { chunk } from '../helpers/chunk';
import { withQuery } from '../helpers/withQuery';

const IDS_PER_REQUEST = 50; // the server's limit for /vocabulary/by-ids

/** One page of words in id order: `{ words, next }`. Pass the previous `next` as `after`; `next` is null at the end. */
export async function getVocabularyPage(after) {
  return api(withQuery('/vocabulary', { after }));
}

/** The words with these ids (those that exist), read in chunks. */
export async function getVocabularyByIds(ids) {
  if (!ids.length) return [];
  const answers = await Promise.all(chunk(ids, IDS_PER_REQUEST).map((some) => api(withQuery('/vocabulary/by-ids', { ids: some }))));
  return answers.flatMap((answer) => answer.words);
}

/** The lesson word spelled like `text`, or null. */
export async function findLessonWord(text) {
  return (await api(`/vocabulary/find?text=${encodeURIComponent(text)}`)).word;
}
