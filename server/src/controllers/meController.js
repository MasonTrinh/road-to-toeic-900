// /app/v1/me: the signed-in learner's profile and preferences.

import { getLearnerProfile } from '../services/me/getLearnerProfile.js';
import { updateLearnerPreferences } from '../services/me/updateLearnerPreferences.js';

export async function handleGetMyProfile(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  return getLearnerProfile(dependencies, learnerId);
}

export async function handleUpdateMyPreferences(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;
  const preferencesPatch = request.body;

  return updateLearnerPreferences(dependencies, learnerId, preferencesPatch);
}
