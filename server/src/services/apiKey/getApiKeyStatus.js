// Does the learner have a key, and since when. The key itself cannot be read back: only its hash is stored.

/**
 * Whether the learner has an API key. Neither the key nor its hash leaves the server.
 * @param {Dependencies} dependencies - uses apiKeyRepository
 * @param {string} learnerId - the learner's Firebase uid
 * @returns {Promise<{ hasKey: boolean, createdAt: string | null }>} `createdAt` is ISO-8601 time
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getApiKeyStatus({ apiKeyRepository }, learnerId) {
  const keyDocument = await apiKeyRepository.readKeyDocumentOfLearner(learnerId);
  return { hasKey: Boolean(keyDocument), createdAt: keyDocument?.createdAt || null };
}
