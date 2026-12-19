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
 * Up to `limit` lesson words in id order, starting after the word `after`: one screen page of the All tab.
 * @param {string | undefined} after - the id to start after (the `next` of the page before); from the first word when missing
 * @param {number} [limit] - how many words (1–100; the server's default 50 when missing)
 * @returns {Promise<{ words: object[], next: string | null }>} words as { id, word, pos, ipa, meaningVi, voice }; `next` is the id to pass as
 *   `after` for the following words, null when there are none. Throws ApiError
 */
export async function getVocabularyPage(after, limit) {
  return api(withQuery('/vocabulary', { after, limit }));
}

/**
 * Every lesson word, read in the largest pages the server allows, for search and games on the All tab.
 * @returns {Promise<object[]>} every word as { id, word, pos, ipa, meaningVi, voice }, in id order. Throws ApiError
 */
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

/**
 * The lesson words with these ids, read in chunks of the server's limit: a Starred page, or all starred words.
 * @param {string[]} ids - lesson word ids, e.g. ["d1-v01"]
 * @returns {Promise<object[]>} the words that exist, in the order asked. Throws ApiError
 */
export async function getVocabularyByIds(ids) {
  if (!ids.length) return [];
  const answers = await Promise.all(chunk(ids, IDS_PER_REQUEST).map((some) => api(withQuery('/vocabulary/by-ids', { ids: some }))));
  return answers.flatMap((answer) => answer.words);
}

/**
 * The lesson word spelled like `text` (any usual letter case), for the word lookup.
 * @param {string} text - the spelling
 * @returns {Promise<object | null>} the word, or null when no lesson has it. Throws ApiError
 */
export async function findLessonWord(text) {
  return (await api(`/vocabulary/find?text=${encodeURIComponent(text)}`)).word;
}
