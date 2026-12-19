// "Undo" of a save: the same tombstone the app writes when a word is removed.

import { removedWordTombstone } from '../../rules/wordRules.js';
import { httpError } from '../../utils/httpError.js';

export async function removeSavedWordForLearner({ wordRepository, now }, learnerId, wordId) {
  const savedWordDocument = await wordRepository.readSavedWordDocument(learnerId, wordId);
  if (!savedWordDocument) throw httpError(404, 'This word is not saved.');
  await wordRepository.updateSavedWordFields(learnerId, wordId, removedWordTombstone(now()));
}
