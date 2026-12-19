// Counts the learner's score from their progress in Firestore and puts it on the board.
// The browser no longer sends a score, so it cannot be faked.

import { boardNameOf, scoreOf } from '../../rules/leaderboard.rules.js';

export async function publishMyScore({ progressRepository, customerRepository }, caller) {
  const score = scoreOf(await progressRepository.scoreInputs(caller.uid));
  await customerRepository.merge(caller.uid, {
    name: boardNameOf(caller),
    photo: caller.picture || null,
    score,
    updatedAt: new Date().toISOString(),
  });
  return { score };
}
