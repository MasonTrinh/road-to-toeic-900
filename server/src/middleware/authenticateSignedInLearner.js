// /app/v1: the caller must be a learner signed in with Google (Firebase ID token in `Authorization: Bearer`).
// Sets request.caller = { learnerId, email, name, picture, kind: CALLER_KIND.signedInLearner }.

import { CALLER_KIND } from '../rules/callerRules.js';
import { httpError } from '../utils/httpError.js';

/**
 * `preHandler` of /app/v1 routes that need sign-in: checks the Firebase ID token in `Authorization: Bearer`.
 * @param {import('fastify').FastifyRequest} request - reads `authorization`; gets `caller` = `{ learnerId, email, name, picture, kind }`
 * @returns {Promise<void>} throws 401 "Not signed in." for a missing, bad, expired or anonymous token
 */
export async function authenticateSignedInLearner(request) {
  const idToken = (request.headers.authorization || '').replace(/^Bearer /, '');
  const signedInLearner = idToken ? await request.server.dependencies.verifyFirebaseIdToken(idToken) : null;
  if (!signedInLearner) throw httpError(401, 'Not signed in.');
  request.caller = { ...signedInLearner, kind: CALLER_KIND.signedInLearner };
}
