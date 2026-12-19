// The lesson words with these ids (those that exist), in the order asked; for screens that list saved lesson words.

import { vocabularyWordForScreens } from '../../rules/contentRules.js';

export async function getVocabularyWordsByIds({ contentRepository }, wordIds) {
  const vocabularyDocuments = await contentRepository.readVocabularyDocumentsByIds(wordIds);
  return vocabularyDocuments.map(vocabularyWordForScreens);
}
