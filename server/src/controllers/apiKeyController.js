// /app/v1/keys: the signed-in learner's API key (for the extension and the public API).

import { getOrCreateApiKey } from '../services/apiKey/getOrCreateApiKey.js';
import { replaceApiKey } from '../services/apiKey/replaceApiKey.js';

/**
 * POST /app/v1/keys: the signed-in learner's API key (for the extension and the public API), made on first use.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId` is the signed-in learner
 * @returns {Promise<{ key: string }>} the key, "rt_" + 43 characters
 */
export async function handleGetOrCreateMyApiKey(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  const key = await getOrCreateApiKey(dependencies, learnerId);
  return { key };
}

/**
 * POST /app/v1/keys/reset: a new key for the signed-in learner; the old one stops working at once.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId` is the signed-in learner
 * @returns {Promise<{ key: string }>} the new key
 */
export async function handleResetMyApiKey(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  const key = await replaceApiKey(dependencies, learnerId);
  return { key };
}
