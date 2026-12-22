// Who a key belongs to, or null for a malformed or unknown key.

import { hashApiKey, isWellFormedApiKey } from '../../rules/apiKeyRules.js';

/**
 * Who an API key belongs to. A malformed key is refused before any Firestore read.
 * @param {Dependencies} dependencies - uses apiKeyRepository
 * @param {string} key - what the caller sent in `X-Api-Key`
 * @returns {Promise<string | null>} the learner's uid, or null for a malformed or unknown key
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function findLearnerIdByApiKey({ apiKeyRepository }, key) {
  if (!isWellFormedApiKey(key)) return null;
  return apiKeyRepository.findLearnerIdByKeyHash(hashApiKey(key));
}
