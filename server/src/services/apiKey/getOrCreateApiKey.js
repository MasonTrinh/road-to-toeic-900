// The learner's key, made on the first request.

import { generateApiKey } from '../../rules/apiKeyRules.js';

/**
 * The learner's API key, made on the first request.
 * @param {Dependencies} dependencies - uses apiKeyRepository, now
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {Promise<string>} the key
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getOrCreateApiKey({ apiKeyRepository, now }, learnerId) {
  const existingKey = await apiKeyRepository.readKeyOfLearner(learnerId);
  if (existingKey) return existingKey;
  const key = generateApiKey();
  await apiKeyRepository.writeKeyOfLearner(learnerId, key, now());
  return key;
}
