// Relative path on purpose: Vercel does not copy the workspace link node_modules/@road-to-toeic/shared.
// Score rules shared with the web app (packages/shared/score.js), applied to what the server reads.

import { displayNameOf, scoreOfProgress } from '../../../packages/shared/score.js';

export const LEADERBOARD_ROW_COUNT = 20;
const DISPLAY_NAME_MAX_LENGTH = 60;

// What the score counts, as progress queries: a lesson word marked known, and an answer that was correct.
export const KNOWN_WORD_QUERY = { collectionName: 'vocabulary', field: 'status', value: 'known' };
export const CORRECT_ANSWER_QUERY = { collectionName: 'answers', field: 'correct', value: true };

/** Same score the web used to compute: known lesson words (not `my-…`) + correct answers. */
export function scoreFromKnownWordsAndCorrectAnswers({ knownIds, correctAnswers }) {
  const knownVocabulary = Object.fromEntries(knownIds.map((id) => [id, KNOWN_WORD_QUERY.value]));
  const correctListening = Object.fromEntries(
    Array.from({ length: correctAnswers }, (_, answerIndex) => [answerIndex, { correct: true }]),
  );
  return scoreOfProgress({ vocab: knownVocabulary, listen: correctListening });
}

export function leaderboardDisplayNameOf(caller) {
  return displayNameOf({ name: caller.name, email: caller.email }).slice(0, DISPLAY_NAME_MAX_LENGTH);
}
