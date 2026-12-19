// One page of the lesson vocabulary for the vocabulary screen, in id order.

import { VOCABULARY_PAGE_SIZE, vocabularyWordForScreens } from '../../rules/contentRules.js';

/** A page of words and `next`: the id to ask for after this page, or null when this was the last one. */
export async function getVocabularyPage({ contentRepository }, { limit = VOCABULARY_PAGE_SIZE, after }) {
  const vocabularyDocuments = await contentRepository.listVocabularyDocumentsAfterId(limit, after);
  const isFullPage = vocabularyDocuments.length === limit;
  return {
    words: vocabularyDocuments.map(vocabularyWordForScreens),
    next: isFullPage ? vocabularyDocuments[vocabularyDocuments.length - 1].id : null,
  };
}
