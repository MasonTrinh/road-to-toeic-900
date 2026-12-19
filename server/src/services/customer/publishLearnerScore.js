// Counts the learner's score from their progress in Firestore and puts it on the board.
// The browser no longer sends a score, so it cannot be faked.

import {
  CORRECT_ANSWER_QUERY,
  KNOWN_WORD_QUERY,
  leaderboardDisplayNameOf,
  scoreFromKnownWordsAndCorrectAnswers,
} from '../../rules/leaderboardRules.js';

export async function publishLearnerScore({ progressRepository, customerRepository, now }, signedInLearner) {
  const scoreInputs = await readScoreInputsOfLearner(progressRepository, signedInLearner.learnerId);
  const score = scoreFromKnownWordsAndCorrectAnswers(scoreInputs);
  await customerRepository.mergeCustomerFields(signedInLearner.learnerId, {
    set: {
      name: leaderboardDisplayNameOf(signedInLearner),
      photo: signedInLearner.picture || null,
      score,
      updatedAt: now(),
    },
  });
  return score;
}

async function readScoreInputsOfLearner(progressRepository, learnerId) {
  const [knownIds, correctAnswers] = await Promise.all([
    progressRepository.listDocumentIdsWhereFieldEquals(
      learnerId,
      KNOWN_WORD_QUERY.collectionName,
      KNOWN_WORD_QUERY.field,
      KNOWN_WORD_QUERY.value,
    ),
    progressRepository.countDocumentsWhereFieldEquals(
      learnerId,
      CORRECT_ANSWER_QUERY.collectionName,
      CORRECT_ANSWER_QUERY.field,
      CORRECT_ANSWER_QUERY.value,
    ),
  ]);
  return { knownIds, correctAnswers };
}
