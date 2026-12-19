'use client';

// Vocabulary words through the API, each answer holding only what the screens need.
// The vocabulary page reads one screen page at a time: All by position (`after` + `limit`), Starred by id.
// Search and games need the whole list, so they read it all (`getAllVocabulary`, `getVocabularyByIds`).
// Lookup reads by text. Every function throws ApiError.

import { api } from '../client';
import { chunk } from '../helpers/chunk';
import { withQuery } from '../helpers/withQuery';

const IDS_PER_REQUEST = 50; // the server's limit for /vocabulary/by-ids
const WORDS_PER_REQUEST_MAX = 100; // the server's limit for `limit` on /vocabulary

/**
 * Up to `limit` words in id order, starting after the word `after`: `{ words, next }`.
 * `next` is the id to pass as `after` for the following words; null when there are none.
 */
export async function getVocabularyPage(after, limit) {
  return api(withQuery('/vocabulary', { after, limit }));
}

/** Every lesson word, read in the largest pages the server allows. */
export async function getAllVocabulary() {
  const words = [];
  let after;
  do {
    const page = await getVocabularyPage(after, WORDS_PER_REQUEST_MAX);
    words.push(...page.words);
    after = page.next;
  } while (after);
  return words;
}

/** The words with these ids (those that exist), in the order asked, read in chunks. */
export async function getVocabularyByIds(ids) {
  if (!ids.length) return [];
  const answers = await Promise.all(chunk(ids, IDS_PER_REQUEST).map((some) => api(withQuery('/vocabulary/by-ids', { ids: some }))));
  return answers.flatMap((answer) => answer.words);
}

/** The lesson word spelled like `text`, or null. */
export async function findLessonWord(text) {
  return (await api(`/vocabulary/find?text=${encodeURIComponent(text)}`)).word;
}
