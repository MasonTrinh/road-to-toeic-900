// /public/v1: the caller may send a personal key in `X-Extension-Key`.
// No key → request.caller = { learnerId: null } (may only look words up). Unknown key → 401 at once.

import { CALLER_KIND } from '../rules/callerRules.js';
import { findLearnerIdByExtensionKey } from '../services/key/findLearnerIdByExtensionKey.js';
import { httpError } from '../utils/httpError.js';

/**
 * `preHandler` of /public/v1: finds who sent the request from the personal key in `X-Extension-Key`.
 * No key: an anonymous caller (may only look words up). Unknown or malformed key: 401 at once.
 * @param {import('fastify').FastifyRequest} request - reads `x-extension-key`; gets `caller` = `{ learnerId, kind }`
 * @returns {Promise<void>}
 */
export async function authenticateByExtensionKey(request) {
  const extensionKey = request.headers['x-extension-key'];
  if (!extensionKey) {
    request.caller = { learnerId: null, kind: CALLER_KIND.anonymous };
    return;
  }
  const learnerId = await findLearnerIdByExtensionKey(request.server.dependencies, extensionKey);
  if (!learnerId) throw httpError(401, 'Invalid key.');
  request.caller = { learnerId, kind: CALLER_KIND.extensionKeyHolder };
}
