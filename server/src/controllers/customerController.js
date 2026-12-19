// /app/v1/customers: read the leaderboard (open), publish my score (signed in).

import { getLeaderboardRows } from '../services/customer/getLeaderboardRows.js';
import { publishLearnerScore } from '../services/customer/publishLearnerScore.js';

/**
 * GET /app/v1/customers/top: the ranking, open to everyone.
 * @param {import('fastify').FastifyRequest} request - needs nothing from the request
 * @returns {Promise<{ rows: { uid: string, name: string, photo: string | null, score: number }[] }>} best score first
 */
export async function handleGetLeaderboard(request) {
  const dependencies = request.server.dependencies;

  const rows = await getLeaderboardRows(dependencies);
  return { rows };
}

/**
 * POST /app/v1/customers/me/score: counts the signed-in learner's score and puts it on the board.
 * @param {import('fastify').FastifyRequest} request - `caller` is the signed-in learner `{ learnerId, email, name, picture }`
 * @returns {Promise<{ score: number }>} the score that was published
 */
export async function handlePublishMyScore(request) {
  const dependencies = request.server.dependencies;
  const signedInLearner = request.caller;

  const score = await publishLearnerScore(dependencies, signedInLearner);
  return { score };
}
