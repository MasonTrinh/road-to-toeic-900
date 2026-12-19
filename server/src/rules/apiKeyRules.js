// What a personal key looks like: "rt_" + 32 random bytes as base64url text (43 characters).

import { randomBytes } from 'node:crypto';

const KEY_PREFIX = 'rt_';
const KEY_RANDOM_BYTES = 32;
const BASE64URL_BITS_PER_CHARACTER = 6;
const KEY_RANDOM_TEXT_LENGTH = Math.ceil((KEY_RANDOM_BYTES * 8) / BASE64URL_BITS_PER_CHARACTER);
const KEY_PATTERN = new RegExp(`^${KEY_PREFIX}[A-Za-z0-9_-]{${KEY_RANDOM_TEXT_LENGTH}}$`);

/**
 * A new random personal key.
 * @returns {string} "rt_" + 32 random bytes as base64url
 */
export function generateExtensionKey() {
  return `${KEY_PREFIX}${randomBytes(KEY_RANDOM_BYTES).toString('base64url')}`;
}

/**
 * Does a value look like a personal key (checked before any Firestore read).
 * @param {unknown} value - what the caller sent in `X-Extension-Key`
 * @returns {boolean}
 */
export function isWellFormedExtensionKey(value) {
  return typeof value === 'string' && KEY_PATTERN.test(value);
}
