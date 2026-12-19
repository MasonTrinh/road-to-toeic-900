// Is this word saved already. Answers before any Gemini call.

import { isSavedWord } from '../../rules/word.rules.js';

export async function checkWord({ wordRepository }, uid, id) {
  return { already: isSavedWord(await wordRepository.get(uid, id)), id };
}
