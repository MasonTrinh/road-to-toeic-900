// Counts the learner's score from their progress in Firestore and puts it on the board.
// The browser no longer sends a score, so it cannot be faked.

import {
  CORRECT_ANSWER_QUERY,
  KNOWN_WORD_QUERY,
  leaderboardDisplayNameOf,
  scoreFromKnownWordsAndCorrectAnswers,
} from '../../rules/leaderboardRules.js';

/**
 * Counts the learner's score from their progress in Firestore and puts it on the board, with their name and photo.
 * The browser sends no score, so it cannot be faked.
 * @param {Dependencies} dependencies - uses progressRepository, customerRepository, now
 * @param {{ learnerId: string, email: string, name?: string, picture?: string }} signedInLearner - the caller
 * @returns {Promise<{ score: number, rank: number }>} the score written and the learner's place on the board, from 1
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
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
  const customersAhead = await customerRepository.countCustomerDocumentsSortedBefore({
    orderBy: 'score',
    direction: 'desc',
    value: score,
    learnerId: signedInLearner.learnerId,
  });
  return { score, rank: customersAhead + 1 };
}

/**
 * What the score counts, read from progress: known lesson words and correct answers.
 * @param {object} progressRepository - the progress repository
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {Promise<{ knownIds: string[], correctAnswers: number }>}
 */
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
