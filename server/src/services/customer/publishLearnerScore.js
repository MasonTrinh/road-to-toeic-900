// Counts the learner's score from their progress in Firestore and puts it on the board.
// The browser no longer sends a score, so it cannot be faked.

import { leaderboardDisplayNameOf, scoreFromKnownWordsAndCorrectAnswers } from '../../rules/leaderboardRules.js';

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

// "Known" words and "correct" answers are what the score counts (see rules/leaderboardRules.js).
async function readScoreInputsOfLearner(progressRepository, learnerId) {
  const [knownIds, correctAnswers] = await Promise.all([
    progressRepository.listDocumentIdsWhereFieldEquals(learnerId, 'vocabulary', 'status', 'known'),
    progressRepository.countDocumentsWhereFieldEquals(learnerId, 'answers', 'correct', true),
  ]);
  return { knownIds, correctAnswers };
}
