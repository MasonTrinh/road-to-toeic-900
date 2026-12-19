// Replaces the learner's key. The old key stops working at once (it no longer matches any doc).

import { newKey } from '../../rules/key.rules.js';

export async function resetKey({ keyRepository }, uid) {
  const key = newKey();
  await keyRepository.saveKey(uid, key, new Date().toISOString());
  return key;
}
