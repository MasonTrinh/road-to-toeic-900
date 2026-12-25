// /app/v1/customers: read the leaderboard (open); read my profile, change my preferences, publish my score (signed in).
// For the last three, allowOnlyOwnCustomer has already checked that `params.customerId` is the caller's own id.

import { getLeaderboardRows } from '../services/customer/getLeaderboardRows.js';
import { getLearnerProfile } from '../services/customer/getLearnerProfile.js';
import { publishLearnerScore } from '../services/customer/publishLearnerScore.js';
import { updateLearnerPreferences } from '../services/customer/updateLearnerPreferences.js';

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
 * GET /app/v1/customers/{customerId}: the learner's profile and preferences.
 * @param {import('fastify').FastifyRequest} request - `params.customerId` is the signed-in learner
 * @returns {Promise<object>} the public fields and preferences the learner has (`{}` for a new learner)
 */
export async function handleGetCustomer(request) {
  const dependencies = request.server.dependencies;
  const customerId = request.params.customerId;

  return getLearnerProfile(dependencies, customerId);
}

/**
 * PATCH /app/v1/customers/{customerId}: changes some preferences; a field sent as null is deleted.
 * @param {import('fastify').FastifyRequest} request - `params.customerId`; `body` is `{ lastPhase?, palette?, design?, dayPercent? }`
 * @returns {Promise<object>} the profile after the change, as GET answers it
 */
export async function handleUpdateCustomerPreferences(request) {
  const dependencies = request.server.dependencies;
  const customerId = request.params.customerId;
  const preferencesPatch = request.body;

  return updateLearnerPreferences(dependencies, customerId, preferencesPatch);
}

/**
 * POST /app/v1/customers/{customerId}/score: counts the learner's score and puts it on the board.
 * @param {import('fastify').FastifyRequest} request - `caller` is the signed-in learner `{ learnerId, email, name, picture }`
 * @returns {Promise<{ score: number, rank: number }>} the score that was published and the learner's rank, from 1
 */
export async function handlePublishCustomerScore(request) {
  const dependencies = request.server.dependencies;
  const signedInLearner = request.caller;

  return publishLearnerScore(dependencies, signedInLearner);
}
