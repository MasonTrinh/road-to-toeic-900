// The learner's key, made on the first request.

import { generateExtensionKey } from '../../rules/keyRules.js';

export async function getOrCreateExtensionKey({ keyRepository, now }, learnerId) {
  const existing = await keyRepository.readKeyOfLearner(learnerId);
  if (existing) return existing;
  const key = generateExtensionKey();
  await keyRepository.writeKeyOfLearner(learnerId, key, now());
  return key;
}
