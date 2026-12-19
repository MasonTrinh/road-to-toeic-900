// Word lookup in the lessons: the lesson word spelled like `text`, in any of the usual letter cases; null if none.

import { usualLetterCasesOf, vocabularyWordForScreens } from '../../rules/contentRules.js';

export async function findVocabularyWordBySpelling({ contentRepository }, text) {
  const vocabularyDocument = await contentRepository.findVocabularyDocumentByWordText(usualLetterCasesOf(text));
  return vocabularyDocument ? vocabularyWordForScreens(vocabularyDocument) : null;
}
