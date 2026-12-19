// The lesson words with these ids (those that exist), in the order asked; for screens that list saved lesson words.

import { vocabularyWordForScreens } from '../../rules/contentRules.js';

/**
 * The lesson words with these ids, for screens that list starred lesson words.
 * @param {Dependencies} dependencies - uses contentRepository
 * @param {string[]} wordIds - e.g. ["d1-v01"]
 * @returns {Promise<object[]>} the words that exist, in the order asked, as the screens show them
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getVocabularyWordsByIds({ contentRepository }, wordIds) {
  const vocabularyDocuments = await contentRepository.readVocabularyDocumentsByIds(wordIds);
  return vocabularyDocuments.map(vocabularyWordForScreens);
}
