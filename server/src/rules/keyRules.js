// What a personal key looks like: "rt_" + 43 base64url characters (32 random bytes).

import { randomBytes } from 'node:crypto';

const KEY_PATTERN = /^rt_[A-Za-z0-9_-]{43}$/;

export function generateExtensionKey() {
  return `rt_${randomBytes(32).toString('base64url')}`;
}

export function isWellFormedExtensionKey(value) {
  return typeof value === 'string' && KEY_PATTERN.test(value);
}
