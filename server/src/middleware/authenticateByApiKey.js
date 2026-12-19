// /public/v1: the caller may send the learner's API key in `X-Api-Key` (every public route uses this key).
// No key → request.caller = { learnerId: null } (may only look words up). Unknown key → 401 at once.

import { CALLER_KIND } from '../rules/callerRules.js';
import { findLearnerIdByApiKey } from '../services/apiKey/findLearnerIdByApiKey.js';
import { httpError } from '../utils/httpError.js';

/**
 * `preHandler` of /public/v1: finds who sent the request from the API key in `X-Api-Key`.
 * No key: an anonymous caller (may only look words up). Unknown or malformed key: 401 at once.
 * @param {import('fastify').FastifyRequest} request - reads `x-api-key`; gets `caller` = `{ learnerId, kind }`
 * @returns {Promise<void>}
 */
export async function authenticateByApiKey(request) {
  const apiKey = request.headers['x-api-key'];
  if (!apiKey) {
    request.caller = { learnerId: null, kind: CALLER_KIND.anonymous };
    return;
  }
  const learnerId = await findLearnerIdByApiKey(request.server.dependencies, apiKey);
  if (!learnerId) throw httpError(401, 'Invalid API key.');
  request.caller = { learnerId, kind: CALLER_KIND.apiKeyHolder };
}
