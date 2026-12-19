// Is this word saved already. Answers before any Gemini call.

import { isWordDocumentSaved } from '../../rules/wordRules.js';

export async function isWordSavedByLearner({ wordRepository }, learnerId, wordId) {
  const savedWordDocument = await wordRepository.readSavedWordDocument(learnerId, wordId);
  return isWordDocumentSaved(savedWordDocument);
}
