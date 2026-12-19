// Is this word saved already. Answers before any Gemini call.

import { isWordDocumentSaved } from '../../rules/wordRules.js';

/**
 * Is this word saved already. Answers before any Gemini call.
 * @param {Dependencies} dependencies - uses wordRepository
 * @param {string} learnerId - the learner's Firebase uid
 * @param {string} wordId - e.g. "my-agenda"
 * @returns {Promise<boolean>} true when saved and not removed
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function isWordSavedByLearner({ wordRepository }, learnerId, wordId) {
  const savedWordDocument = await wordRepository.readSavedWordDocument(learnerId, wordId);
  return isWordDocumentSaved(savedWordDocument);
}
