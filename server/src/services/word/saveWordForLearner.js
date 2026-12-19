// Saves a word for the learner.
//   1. Check the request: a word to save, an id that matches it, a usable entry when one is sent.
//   2. No `entry` sent → check first, so a repeat costs no Gemini quota, then look the word up.
//   3. Gemini may give the base form ("reluctantly" → "reluctant"): never overwrite a word saved under it.
//   4. Write.

import { cleanEntry, isSavedWord, lookupText, newSavedWord, sentenceOf, wordId } from '../../rules/wordRules.js';
import { httpError } from '../../utils/httpError.js';
import { explainWord } from './lookUpWordInSentence.js';

export async function saveWord(deps, uid, { id, text: sentText, sentence: sentSentence, entry: sentEntry }, log) {
  const { wordRepository, now } = deps;
  const isSaved = async (candidateId) => isSavedWord(await wordRepository.get(uid, candidateId));
  // Step 1
  const text = lookupText(sentText);
  if (!text) throw httpError(400, 'Nothing to look up.');
  if (wordId(text) !== id) throw httpError(400, 'The id does not match the text.');
  const givenEntry = sentEntry === undefined ? null : cleanEntry(sentEntry);
  if (sentEntry !== undefined && !givenEntry) throw httpError(400, 'The entry is not a usable word.');
  const sentence = sentenceOf(sentSentence, text);

  // Step 2
  if (!givenEntry && (await isSaved(id))) return { saved: false, already: true, id };
  const entry = givenEntry || (await explainWord(deps, text, sentence, log));

  // Step 3
  const finalId = wordId(entry.word);
  if (finalId !== id && (await isSaved(finalId))) return { saved: false, already: true, id: finalId };

  // Step 4
  const word = newSavedWord(entry, sentence, now());
  await wordRepository.set(uid, finalId, word);
  return { saved: true, id: finalId, word };
}
