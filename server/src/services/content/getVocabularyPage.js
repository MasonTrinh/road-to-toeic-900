// One page of the lesson vocabulary for the vocabulary screen, in id order.

import { VOCABULARY_PAGE_SIZE, vocabularyWordForScreens } from '../../rules/contentRules.js';

/**
 * One page of lesson words in id order, for the vocabulary screen.
 * @param {Dependencies} dependencies - uses contentRepository
 * @param {{ limit?: number, after?: string }} pageRequest - page size (VOCABULARY_PAGE_SIZE by default) and the id to start after
 * @returns {Promise<{ words: object[], next: string | null }>} `next` is the id to ask after, null on the last page
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getVocabularyPage({ contentRepository }, { limit = VOCABULARY_PAGE_SIZE, after }) {
  const vocabularyDocuments = await contentRepository.listVocabularyDocumentsAfterId(limit, after);
  const isFullPage = vocabularyDocuments.length === limit;
  return {
    words: vocabularyDocuments.map(vocabularyWordForScreens),
    next: isFullPage ? vocabularyDocuments[vocabularyDocuments.length - 1].id : null,
  };
}
