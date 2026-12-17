// Vocabulary indexes: one doc per Phase, plus the word id → Phase table.

export async function getVocabularyPhases({ contentRepository }) {
  return contentRepository.vocabularyPhases();
}

export async function getVocabularyIndex({ contentRepository }, phase) {
  return contentRepository.vocabularyIndex(phase);
}
