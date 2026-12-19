// Replaces the learner's key. The old key stops working at once (it no longer matches any doc).

import { generateApiKey } from '../../rules/apiKeyRules.js';

/**
 * Replaces the learner's key. The old key stops working at once (it no longer matches any doc).
 * @param {Dependencies} dependencies - uses apiKeyRepository, now
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {Promise<string>} the new key
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function replaceApiKey({ apiKeyRepository, now }, learnerId) {
  const key = generateApiKey();
  await apiKeyRepository.writeKeyOfLearner(learnerId, key, now());
  return key;
}
