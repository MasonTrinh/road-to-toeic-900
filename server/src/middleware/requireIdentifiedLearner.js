// For routes that act on an account (save, check, remove): a caller without a learnerId is refused.

import { httpError } from '../utils/httpError.js';

/**
 * `preHandler` of routes that act on an account (check, save, remove a word): refuses a caller without a
 * learnerId, that is /public/v1 without a personal key.
 * @param {import('fastify').FastifyRequest} request - reads `caller.learnerId`
 * @returns {Promise<void>} throws 401 "A personal key is required."
 */
export async function requireIdentifiedLearner(request) {
  if (!request.caller?.learnerId) throw httpError(401, 'A personal key is required.');
}
