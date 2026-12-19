// Who a key belongs to, or null for a malformed or unknown key.

import { isWellFormedExtensionKey } from '../../rules/apiKeyRules.js';

/**
 * Who a personal key belongs to. A malformed key is refused before any Firestore read.
 * @param {Dependencies} dependencies - uses keyRepository
 * @param {string} key - what the caller sent in `X-Extension-Key`
 * @returns {Promise<string | null>} the learner's uid, or null for a malformed or unknown key
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function findLearnerIdByExtensionKey({ keyRepository }, key) {
  if (!isWellFormedExtensionKey(key)) return null;
  return keyRepository.findLearnerIdByKey(key);
}
