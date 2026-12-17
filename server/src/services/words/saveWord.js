// Saves a word for the learner.
//   1. No `entry` sent → check first, so a repeat costs no Gemini quota, then look the word up.
//   2. Gemini may give the base form ("reluctantly" → "reluctant"): never overwrite a word saved under it.
//   3. Write.

import { newSavedWord, wordId } from '../../rules/word.rules.js';
import { lookupWord } from './lookupWord.js';

export async function saveWord(deps, uid, { id, text, sentence, entry: givenEntry }, log) {
  const { wordRepository } = deps;
  // Step 1
  if (!givenEntry && (await wordRepository.isSaved(uid, id))) return { saved: false, already: true, id };
  const entry = givenEntry || (await lookupWord(deps, text, sentence, log));

  // Step 2
  const finalId = wordId(entry.word);
  if (finalId !== id && (await wordRepository.isSaved(uid, finalId))) return { saved: false, already: true, id: finalId };

  // Step 3
  const word = newSavedWord(entry, sentence, new Date().toISOString());
  await wordRepository.save(uid, finalId, word);
  return { saved: true, id: finalId, word };
}
