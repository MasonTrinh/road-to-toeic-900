// Who a key belongs to, or null for a malformed or unknown key.

import { isKey } from '../../rules/key.rules.js';

export async function uidOfKey({ keyRepository }, key) {
  if (!isKey(key)) return null;
  return keyRepository.uidOfKey(key);
}
