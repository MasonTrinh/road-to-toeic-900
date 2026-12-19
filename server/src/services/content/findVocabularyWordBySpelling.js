// Word lookup in the lessons: the lesson word spelled like `text`, in any of the usual letter cases; null if none.

import { vocabularyWordForScreens } from '../../rules/contentRules.js';

export async function findVocabularyWordBySpelling({ contentRepository }, text) {
  const lowerCase = text.toLowerCase();
  const capitalized = lowerCase[0].toUpperCase() + lowerCase.slice(1);
  const spellings = [...new Set([text, lowerCase, capitalized])];
  const vocabularyDocument = await contentRepository.findVocabularyDocumentByWordText(spellings);
  return vocabularyDocument ? vocabularyWordForScreens(vocabularyDocument) : null;
}
