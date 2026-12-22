// /app/v1/me: the signed-in learner's profile and preferences.

import { getLearnerProfile } from '../services/customer/getLearnerProfile.js';
import { updateLearnerPreferences } from '../services/customer/updateLearnerPreferences.js';

/**
 * GET /app/v1/me: the signed-in learner's profile and preferences.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId` is the signed-in learner
 * @returns {Promise<object>} the public fields and preferences the learner has (`{}` for a new learner)
 */
export async function handleGetMyProfile(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  return getLearnerProfile(dependencies, learnerId);
}

/**
 * PATCH /app/v1/me: changes some preferences; a field sent as null is deleted.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId`; `body` is `{ lastPhase?, palette?, dayPercent? }`
 * @returns {Promise<object>} the profile after the change, as GET /me answers it
 */
export async function handleUpdateMyPreferences(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const preferencesPatch = request.body;

  return updateLearnerPreferences(dependencies, learnerId, preferencesPatch);
}
