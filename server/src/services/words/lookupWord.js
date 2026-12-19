// Explains a word in its sentence: meaning from Gemini, then pronunciation files.

import { entryFromGemini, lookupText, sentenceOf } from '../../rules/word.rules.js';
import { httpError } from '../../utils/httpError.js';

/** The request's text cleaned to a word, explained in its sentence (the text itself when none is sent). */
export async function lookupWord(deps, { text, sentence }, log) {
  const word = lookupText(text);
  if (!word) throw httpError(400, 'Nothing to look up.');
  return explainWord(deps, word, sentenceOf(sentence, word), log);
}

/** The entry of an already cleaned word; saveWord uses it too. */
export async function explainWord({ askGemini, findVoice }, text, sentence, log) {
  const answer = await askGemini(text, sentence);
  return entryFromGemini(answer, await findVoice(answer.word, log));
}
