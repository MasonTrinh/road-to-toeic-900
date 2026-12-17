// Explains a word in its sentence: meaning from Gemini, then pronunciation files.

import { entryFromGemini } from '../../rules/word.rules.js';

export async function lookupWord({ askGemini, findVoice }, text, sentence, log) {
  const answer = await askGemini(text, sentence);
  return entryFromGemini(answer, await findVoice(answer.word, log));
}
