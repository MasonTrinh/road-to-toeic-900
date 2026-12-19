// Saves a word for the learner.
//   1. Check the request: a word to save, an id that matches it, a usable entry when one is sent.
//   2. No `entry` sent → check first, so a repeat costs no Gemini quota, then look the word up.
//   3. Gemini may give the base form ("reluctantly" → "reluctant"): never overwrite a word saved under it.
//   4. Write.

import {
  cleanSentWordEntry,
  cleanTextToLookUpWord,
  isWordDocumentSaved,
  newSavedWordDocument,
  savedWordIdForText,
  sentenceToExplainIn,
} from '../../rules/wordRules.js';
import { httpError } from '../../utils/httpError.js';
import { explainWordWithGeminiAndAudio } from './explainWordWithGeminiAndAudio.js';

export async function saveWordForLearner(
  dependencies,
  learnerId,
  { wordId, text: sentText, sentence: sentSentence, entry: sentEntry },
  log,
) {
  const { wordRepository, now } = dependencies;
  const isSavedByLearner = async (candidateWordId) =>
    isWordDocumentSaved(await wordRepository.readSavedWordDocument(learnerId, candidateWordId));

  // Step 1
  const text = cleanTextToLookUpWord(sentText);
  if (!text) throw httpError(400, 'Nothing to look up.');
  if (savedWordIdForText(text) !== wordId) throw httpError(400, 'The id does not match the text.');
  const sentEntryCleaned = sentEntry === undefined ? null : cleanSentWordEntry(sentEntry);
  if (sentEntry !== undefined && !sentEntryCleaned) throw httpError(400, 'The entry is not a usable word.');
  const sentence = sentenceToExplainIn(sentSentence, text);

  // Step 2
  if (!sentEntryCleaned && (await isSavedByLearner(wordId))) return { saved: false, already: true, id: wordId };
  const entry = sentEntryCleaned || (await explainWordWithGeminiAndAudio(dependencies, text, sentence, log));

  // Step 3
  const baseFormWordId = savedWordIdForText(entry.word);
  if (baseFormWordId !== wordId && (await isSavedByLearner(baseFormWordId))) {
    return { saved: false, already: true, id: baseFormWordId };
  }

  // Step 4
  const savedWordDocument = newSavedWordDocument(entry, sentence, now());
  await wordRepository.writeSavedWordDocument(learnerId, baseFormWordId, savedWordDocument);
  return { saved: true, id: baseFormWordId, word: savedWordDocument };
}
