// Word lookup in the lessons: the lesson word spelled like `text`, in any of the usual letter cases; null if none.

import { usualLetterCasesOf, vocabularyWordForScreens } from '../../rules/contentRules.js';

/**
 * Word lookup in the lessons: the lesson word spelled like `text`, in any of the usual letter cases.
 * @param {Dependencies} dependencies - uses contentRepository
 * @param {string} text - the spelling, as typed
 * @returns {Promise<object | null>} the word as the screens show it (vocabularyWordForScreens), or null
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function findVocabularyWordBySpelling({ contentRepository }, text) {
  const vocabularyDocument = await contentRepository.findVocabularyDocumentByWordText(usualLetterCasesOf(text));
  return vocabularyDocument ? vocabularyWordForScreens(vocabularyDocument) : null;
}
