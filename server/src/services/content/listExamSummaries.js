// The exam room's list: every usable test without its questions.

import { usablePaperSummaries } from '../../../../packages/shared/exam/paper.js';

const CACHE_KEY = 'exam-summaries'; // push-exam clears it (packages/shared/contentCache.js)

/**
 * The exam room's list: a summary (number, year, question counts, times) of every usable test.
 * @param {Dependencies} dependencies - uses contentRepository
 * @returns {Promise<object[]>} one summary per test, by test number
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function listExamSummaries({ contentRepository }) {
  return contentRepository.readValueMadeFromExamDocuments(CACHE_KEY, usablePaperSummaries);
}
