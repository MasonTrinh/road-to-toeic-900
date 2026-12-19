// Word lookup: the text the caller sent, cleaned to one word, explained in its sentence (the word itself when none is sent).

import { cleanTextToLookUpWord, sentenceToExplainIn } from '../../rules/wordRules.js';
import { httpError } from '../../utils/httpError.js';
import { explainWordWithGeminiAndAudio } from './explainWordWithGeminiAndAudio.js';

/**
 * Word lookup: the text the caller sent, cleaned to one word, explained in its sentence (the word itself
 * when none is sent).
 * @param {Dependencies} dependencies - uses askGeminiToExplainWord, findPronunciationAudioUrls
 * @param {{ text: string, sentence?: string }} lookUpRequest - what the caller sent
 * @param {{ warn: Function }} log - the request's logger
 * @returns {Promise<object>} the entry; 400 "Nothing to look up." when no word is left after cleaning
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function lookUpWordInSentence(dependencies, { text, sentence }, log) {
  const word = cleanTextToLookUpWord(text);
  if (!word) throw httpError(400, 'Nothing to look up.');
  const sentenceToExplain = sentenceToExplainIn(sentence, word);
  return explainWordWithGeminiAndAudio(dependencies, { word, sentence: sentenceToExplain }, log);
}
