// /app/v1/me: the signed-in learner's profile and preferences.

import { getMe } from '../services/me/getLearnerProfile.js';
import { updateMe } from '../services/me/updateLearnerPreferences.js';

export async function readMe(request) {
  return getMe(request.server.deps, request.caller.uid);
}

export async function patchMe(request) {
  return updateMe(request.server.deps, request.caller.uid, request.body);
}
