// Word lookup: the text the caller sent, cleaned to one word, explained in its sentence (the word itself when none is sent).

import { cleanTextToLookUpWord, sentenceToExplainIn } from '../../rules/wordRules.js';
import { httpError } from '../../utils/httpError.js';
import { explainWordWithGeminiAndAudio } from './explainWordWithGeminiAndAudio.js';

export async function lookUpWordInSentence(dependencies, { text, sentence }, log) {
  const word = cleanTextToLookUpWord(text);
  if (!word) throw httpError(400, 'Nothing to look up.');
  const sentenceToExplain = sentenceToExplainIn(sentence, word);
  return explainWordWithGeminiAndAudio(dependencies, { word, sentence: sentenceToExplain }, log);
}
