// Relative path on purpose: Vercel does not copy the workspace link node_modules/@road-to-toeic/shared.
// Score rules shared with the web app (packages/shared/score.js), applied to what the server reads.

import { displayNameOf, scoreOfProgress } from '../../../packages/shared/score.js';

export const LEADERBOARD_ROW_COUNT = 20;

/** Same score the web used to compute: known lesson words (not `my-…`) + correct answers. */
export function scoreFromKnownWordsAndCorrectAnswers({ knownIds, correctAnswers }) {
  const knownVocabulary = Object.fromEntries(knownIds.map((id) => [id, 'known']));
  const correctListening = Object.fromEntries(
    Array.from({ length: correctAnswers }, (_, answerIndex) => [answerIndex, { correct: true }]),
  );
  return scoreOfProgress({ vocab: knownVocabulary, listen: correctListening });
}

export function leaderboardDisplayNameOf(caller) {
  return displayNameOf({ name: caller.name, email: caller.email }).slice(0, 60);
}
