// /app/v1: the caller must be a learner signed in with Google (Firebase ID token in `Authorization: Bearer`).
// Sets request.caller = { learnerId, email, name, picture, kind: CALLER_KIND.signedInLearner }.

import { CALLER_KIND } from '../rules/callerRules.js';
import { httpError } from '../utils/httpError.js';

export async function authenticateSignedInLearner(request) {
  const idToken = (request.headers.authorization || '').replace(/^Bearer /, '');
  const signedInLearner = idToken ? await request.server.dependencies.verifyFirebaseIdToken(idToken) : null;
  if (!signedInLearner) throw httpError(401, 'Not signed in.');
  request.caller = { ...signedInLearner, kind: CALLER_KIND.signedInLearner };
}
