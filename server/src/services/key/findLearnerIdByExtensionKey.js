// Who a key belongs to, or null for a malformed or unknown key.

import { isWellFormedExtensionKey } from '../../rules/keyRules.js';

export async function findLearnerIdByExtensionKey({ keyRepository }, key) {
  if (!isWellFormedExtensionKey(key)) return null;
  return keyRepository.findLearnerIdByKey(key);
}
