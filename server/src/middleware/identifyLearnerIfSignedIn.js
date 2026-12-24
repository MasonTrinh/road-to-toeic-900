// /app/v1 routes open to guests: a caller who sends a token is identified, one who sends none stays a guest.

import { authenticateSignedInLearner } from './authenticateSignedInLearner.js';

/**
 * `preHandler` of routes with optional sign-in.
 * @param {import('fastify').FastifyRequest} request - gets `caller` only when `authorization` is sent
 * @returns {Promise<void>} throws 401 "Not signed in." for a token that is sent but not valid
 */
export async function identifyLearnerIfSignedIn(request) {
  if (request.headers.authorization !== undefined) await authenticateSignedInLearner(request);
}
