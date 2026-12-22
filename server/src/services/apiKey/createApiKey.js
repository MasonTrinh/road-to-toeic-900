// The learner's first key. Shown once: only its hash is stored.

import { httpError } from '../../utils/httpError.js';
import { replaceApiKey } from './replaceApiKey.js';

/**
 * Makes the learner's first API key. The answer is the only time the key can be seen.
 * @param {Dependencies} dependencies - uses apiKeyRepository, now
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {Promise<string>} the key; throws 409 when the learner already has one (a reset must be asked for)
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function createApiKey(dependencies, learnerId) {
  const existingKeyDocument = await dependencies.apiKeyRepository.readKeyDocumentOfLearner(learnerId);
  if (existingKeyDocument) throw httpError(409, 'You already have an API key. Reset it to get a new one.');
  return replaceApiKey(dependencies, learnerId);
}
