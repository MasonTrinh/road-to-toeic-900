// Saves a word for the learner. A repeat costs no Gemini quota: the save checks first, and only looks the word up
// when the request brings no entry.

import {
  cleanSentWordEntry,
  cleanTextToLookUpWord,
  newSavedWordDocument,
  savedWordIdForText,
  sentenceToExplainIn,
} from '../../rules/wordRules.js';
import { httpError } from '../../utils/httpError.js';
import { explainWordWithGeminiAndAudio } from './explainWordWithGeminiAndAudio.js';
import { isWordSavedByLearner } from './isWordSavedByLearner.js';

export async function saveWordForLearner(dependencies, learnerId, saveWordRequest, log) {
  const { wordId, text, sentence, cleanedSentEntry } = checkedSaveWordRequest(saveWordRequest);
  if (!cleanedSentEntry && (await isWordSavedByLearner(dependencies, learnerId, wordId)))
    return alreadySavedAnswer(wordId);

  const entry = cleanedSentEntry || (await explainWordWithGeminiAndAudio(dependencies, { word: text, sentence }, log));
  // Gemini may give the base form ("reluctantly" → "reluctant"): never overwrite a word saved under it.
  const baseFormWordId = savedWordIdForText(entry.word);
  if (baseFormWordId !== wordId && (await isWordSavedByLearner(dependencies, learnerId, baseFormWordId)))
    return alreadySavedAnswer(baseFormWordId);

  const savedWordDocument = newSavedWordDocument(entry, sentence, dependencies.now());
  await dependencies.wordRepository.writeSavedWordDocument(learnerId, baseFormWordId, savedWordDocument);
  return { saved: true, id: baseFormWordId, word: savedWordDocument };
}

/** The request cleaned, or 400: a word to save, an id that matches it, a usable entry when one is sent. */
function checkedSaveWordRequest({ wordId, text: sentText, sentence: sentSentence, entry: sentEntry }) {
  const text = cleanTextToLookUpWord(sentText);
  if (!text) throw httpError(400, 'Nothing to look up.');
  if (savedWordIdForText(text) !== wordId) throw httpError(400, 'The id does not match the text.');
  const sentEntryCleaned = sentEntry === undefined ? null : cleanSentWordEntry(sentEntry);
  if (sentEntry !== undefined && !sentEntryCleaned) throw httpError(400, 'The entry is not a usable word.');
  return { wordId, text, sentence: sentenceToExplainIn(sentSentence, text), cleanedSentEntry: sentEntryCleaned };
}

function alreadySavedAnswer(savedWordId) {
  return { saved: false, already: true, id: savedWordId };
}
