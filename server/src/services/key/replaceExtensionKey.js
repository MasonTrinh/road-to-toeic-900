// Replaces the learner's key. The old key stops working at once (it no longer matches any doc).

import { generateExtensionKey } from '../../rules/keyRules.js';

export async function replaceExtensionKey({ keyRepository, now }, learnerId) {
  const key = generateExtensionKey();
  await keyRepository.writeKeyOfLearner(learnerId, key, now());
  return key;
}
