// The learner's key, made on the first request.

import { generateExtensionKey } from '../../rules/apiKeyRules.js';

/**
 * The learner's personal key, made on the first request.
 * @param {Dependencies} dependencies - uses keyRepository, now
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {Promise<string>} the key
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getOrCreateExtensionKey({ keyRepository, now }, learnerId) {
  const existingKey = await keyRepository.readKeyOfLearner(learnerId);
  if (existingKey) return existingKey;
  const key = generateExtensionKey();
  await keyRepository.writeKeyOfLearner(learnerId, key, now());
  return key;
}
