// Counts the learner's score from their progress in Firestore and puts it on the board.
// The browser no longer sends a score, so it cannot be faked.

import { boardNameOf, scoreOf } from '../../rules/leaderboard.rules.js';

// "Known" words and "correct" answers are what the score counts (see rules/leaderboard.rules.js).
const readScoreInputs = async (progressRepository, uid) => {
  const [knownIds, correctAnswers] = await Promise.all([
    progressRepository.idsWhere(uid, 'vocabulary', 'status', 'known'),
    progressRepository.countWhere(uid, 'answers', 'correct', true),
  ]);
  return { knownIds, correctAnswers };
};

export async function publishMyScore({ progressRepository, customerRepository }, caller) {
  const score = scoreOf(await readScoreInputs(progressRepository, caller.uid));
  await customerRepository.save(caller.uid, {
    set: { name: boardNameOf(caller), photo: caller.picture || null, score, updatedAt: new Date().toISOString() },
  });
  return { score };
}
