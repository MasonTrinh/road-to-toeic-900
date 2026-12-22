// What an API key looks like: "rt_" + 32 random bytes as base64url text (43 characters).

import { createHash, randomBytes } from 'node:crypto';

const KEY_PREFIX = 'rt_';
const KEY_RANDOM_BYTES = 32;
const BASE64URL_BITS_PER_CHARACTER = 6;
const KEY_RANDOM_TEXT_LENGTH = Math.ceil((KEY_RANDOM_BYTES * 8) / BASE64URL_BITS_PER_CHARACTER);
const KEY_PATTERN = new RegExp(`^${KEY_PREFIX}[A-Za-z0-9_-]{${KEY_RANDOM_TEXT_LENGTH}}$`);

/**
 * A new random API key.
 * @returns {string} "rt_" + 32 random bytes as base64url
 */
export function generateApiKey() {
  return `${KEY_PREFIX}${randomBytes(KEY_RANDOM_BYTES).toString('base64url')}`;
}

/**
 * Does a value look like an API key (checked before any Firestore read).
 * @param {unknown} value - what the caller sent in `X-Api-Key`
 * @returns {boolean}
 */
export function isWellFormedApiKey(value) {
  return typeof value === 'string' && KEY_PATTERN.test(value);
}

/**
 * What the database stores instead of the key, so reading the database gives nobody a working key.
 * Plain SHA-256 without a salt is enough: the key is 32 random bytes, so it cannot be guessed like a password.
 * @param {string} key - a well-formed key
 * @returns {string} SHA-256 as 64 hex characters
 */
export function hashApiKey(key) {
  return createHash('sha256').update(key).digest('hex');
}
