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

/**
 * Saves a word for the learner. A repeat costs no Gemini quota: the save checks first, and only looks the word
 * up when the request brings no entry.
 * @param {Dependencies} dependencies - uses wordRepository, now, and Gemini through explainWordWithGeminiAndAudio
 * @param {string} learnerId - the learner's Firebase uid
 * @param {{ wordId: string, text: string, sentence?: string, entry?: object }} saveWordRequest - what the caller sent
 * @param {{ warn: Function }} log - the request's logger
 * @returns {Promise<object>} `{ saved: true, id, word }`, or `{ saved: false, already: true, id }` when the word (or its
 *   base form) was saved before; 400 for a bad request
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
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

/**
 * The request cleaned, or 400: a word to save, an id that matches it, a usable entry when one is sent.
 * @param {{ wordId: string, text: string, sentence?: string, entry?: object }} saveWordRequest - what the caller sent
 * @returns {{ wordId: string, text: string, sentence: string, cleanedSentEntry: object | null }}
 */
function checkedSaveWordRequest({ wordId, text: sentText, sentence: sentSentence, entry: sentEntry }) {
  const text = cleanTextToLookUpWord(sentText);
  if (!text) throw httpError(400, 'Nothing to look up.');
  if (savedWordIdForText(text) !== wordId) throw httpError(400, 'The id does not match the text.');
  const sentEntryCleaned = sentEntry === undefined ? null : cleanSentWordEntry(sentEntry);
  if (sentEntry !== undefined && !sentEntryCleaned) throw httpError(400, 'The entry is not a usable word.');
  return { wordId, text, sentence: sentenceToExplainIn(sentSentence, text), cleanedSentEntry: sentEntryCleaned };
}

/**
 * The answer for a word that was saved before.
 * @param {string} savedWordId - the id it is saved under
 * @returns {{ saved: false, already: true, id: string }}
 */
function alreadySavedAnswer(savedWordId) {
  return { saved: false, already: true, id: savedWordId };
}
