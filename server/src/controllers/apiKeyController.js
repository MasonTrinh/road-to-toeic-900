// /app/v1/keys: the signed-in learner's API key (for the extension and the public API).

import { createApiKey } from '../services/apiKey/createApiKey.js';
import { getApiKeyStatus } from '../services/apiKey/getApiKeyStatus.js';
import { replaceApiKey } from '../services/apiKey/replaceApiKey.js';

/**
 * GET /app/v1/keys: whether the signed-in learner has an API key. The key itself cannot be read back.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId` is the signed-in learner
 * @returns {Promise<{ hasKey: boolean, createdAt: string | null }>}
 */
export async function handleGetMyApiKeyStatus(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  return getApiKeyStatus(dependencies, learnerId);
}

/**
 * POST /app/v1/keys: makes the signed-in learner's first API key (for the extension and the public API).
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId` is the signed-in learner
 * @returns {Promise<{ key: string }>} the key, "rt_" + 43 characters, shown this once; 409 when they already have one
 */
export async function handleCreateMyApiKey(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  const key = await createApiKey(dependencies, learnerId);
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
