// Replaces the learner's key. The old key stops working at once (it no longer matches any doc).

import { generateApiKey, hashApiKey } from '../../rules/apiKeyRules.js';

/**
 * Replaces the learner's key. The old key stops working at once (it no longer matches any doc).
 * @param {Dependencies} dependencies - uses apiKeyRepository, now
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {Promise<string>} the new key; only its hash is stored, so this is the only time it can be seen
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function replaceApiKey({ apiKeyRepository, now }, learnerId) {
  const key = generateApiKey();
  await apiKeyRepository.writeKeyHashOfLearner(learnerId, hashApiKey(key), now());
  return key;
}
