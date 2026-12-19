// The entry of an already cleaned word: its meaning in the sentence from Gemini, then pronunciation audio files.
// Used by a lookup and by a save that arrives without an entry.

import { wordEntryFromGeminiAnswer } from '../../rules/wordRules.js';

/**
 * The entry of an already cleaned word: its meaning in the sentence from Gemini, then pronunciation files.
 * Used by a lookup and by a save that arrives without an entry.
 * @param {Dependencies} dependencies - uses askGeminiToExplainWord, findPronunciationAudioUrls
 * @param {{ word: string, sentence: string }} wordInSentence - the cleaned word and the sentence to explain it in
 * @param {{ warn: Function }} log - the request's logger
 * @returns {Promise<object>} `{ word, pos, ipa, meaningVi, example, voice }`
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function explainWordWithGeminiAndAudio(
  { askGeminiToExplainWord, findPronunciationAudioUrls },
  { word, sentence },
  log,
) {
  const geminiAnswer = await askGeminiToExplainWord(word, sentence);
  const audioUrls = await findPronunciationAudioUrls(geminiAnswer.word, log);
  return wordEntryFromGeminiAnswer(geminiAnswer, audioUrls);
}
