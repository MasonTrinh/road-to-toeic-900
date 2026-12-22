import { createHash } from 'node:crypto';

/**
 * The same as hashApiKey in server/src/rules/apiKeyRules.js (server/test/apiKey.test.js pins the format).
 * @param {string} key - the plain API key
 * @returns {string} SHA-256 as 64 hex characters
 */
export function hashOfKey(key) {
  return createHash('sha256').update(key).digest('hex');
}
