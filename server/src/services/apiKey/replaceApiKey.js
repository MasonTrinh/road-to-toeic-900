// Replaces the learner's key. The old key stops working at once (it no longer matches any doc).

import { generateExtensionKey } from '../../rules/apiKeyRules.js';

/**
 * Replaces the learner's key. The old key stops working at once (it no longer matches any doc).
 * @param {Dependencies} dependencies - uses keyRepository, now
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {Promise<string>} the new key
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function replaceExtensionKey({ keyRepository, now }, learnerId) {
  const key = generateExtensionKey();
  await keyRepository.writeKeyOfLearner(learnerId, key, now());
  return key;
}
