// The learner's key, made on the first request.

import { newKey } from '../../rules/key.rules.js';

export async function getKey({ keyRepository }, uid) {
  const existing = await keyRepository.keyOf(uid);
  if (existing) return existing;
  const key = newKey();
  await keyRepository.saveKey(uid, key, new Date().toISOString());
  return key;
}
