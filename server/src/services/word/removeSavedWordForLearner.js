// "Undo" of a save: the same tombstone the app writes when a word is removed.

import { removedWordTombstone } from '../../rules/wordRules.js';
import { httpError } from '../../utils/httpError.js';

/**
 * "Undo" of a save: writes the same tombstone the app writes when a word is removed.
 * @param {Dependencies} dependencies - uses wordRepository, now
 * @param {string} learnerId - the learner's Firebase uid
 * @param {string} wordId - e.g. "my-agenda"
 * @returns {Promise<void>} throws 404 "This word is not saved."
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function removeSavedWordForLearner({ wordRepository, now }, learnerId, wordId) {
  const savedWordDocument = await wordRepository.readSavedWordDocument(learnerId, wordId);
  if (!savedWordDocument) throw httpError(404, 'This word is not saved.');
  await wordRepository.updateSavedWordFields(learnerId, wordId, removedWordTombstone(now()));
}
