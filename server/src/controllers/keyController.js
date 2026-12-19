// /app/v1/keys: the signed-in learner's personal key for the extension.

import { getOrCreateExtensionKey } from '../services/key/getOrCreateExtensionKey.js';
import { replaceExtensionKey } from '../services/key/replaceExtensionKey.js';

/**
 * POST /app/v1/keys: the signed-in learner's personal key for the extension, made on first use.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId` is the signed-in learner
 * @returns {Promise<{ key: string }>} the key, "rt_" + 43 characters
 */
export async function handleGetOrCreateMyExtensionKey(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  const key = await getOrCreateExtensionKey(dependencies, learnerId);
  return { key };
}

/**
 * POST /app/v1/keys/reset: a new key for the signed-in learner; the old one stops working at once.
 * @param {import('fastify').FastifyRequest} request - `caller.learnerId` is the signed-in learner
 * @returns {Promise<{ key: string }>} the new key
 */
export async function handleResetMyExtensionKey(request) {
  const dependencies = request.server.dependencies;
  const learnerId = request.caller.learnerId;

  const key = await replaceExtensionKey(dependencies, learnerId);
  return { key };
}
