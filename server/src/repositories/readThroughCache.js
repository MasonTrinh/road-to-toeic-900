// Two cache levels in front of a Firestore read, for data every learner reads alike (content):
// this instance's memory for `maxAgeMs` → the cache shared by all server instances (integrations/redis.js) → Firestore.

import { NO_SHARED_CACHE } from '../utils/noSharedCache.js';

/**
 * A reader with two cache levels in front of Firestore: memory for `maxAgeMs`, then the shared cache.
 * @param {object} options
 * @param {number} options.maxAgeMs - how long this instance's memory keeps a value
 * @param {() => number} options.now - the time in ms (tests pass their own)
 * @param {{ get: Function, set: Function }} [options.sharedCache] - the shared cache; NO_SHARED_CACHE by default
 * @returns {(key: string, readFromFirestore: () => Promise<unknown>) => Promise<unknown>} the reader
 */
export function createReadThroughCache({ maxAgeMs, now, sharedCache = NO_SHARED_CACHE }) {
  const memoryCache = new Map(); // key → { storedAt, value }

  /**
   * The cached value of `key`, else what `readFromFirestore()` gives, which is then cached.
   * @param {string} key - the cache key, e.g. "day/day-3"
   * @param {() => Promise<unknown>} readFromFirestore - the read to run on a miss
   * @returns {Promise<unknown>} the value
   */
  return async function read(key, readFromFirestore) {
    const memoryEntry = memoryCache.get(key);
    if (memoryEntry && now() - memoryEntry.storedAt < maxAgeMs) return memoryEntry.value;
    const value = await readThroughSharedCache(sharedCache, key, readFromFirestore);
    memoryCache.set(key, { storedAt: now(), value });
    return value;
  };
}

/**
 * The shared cache's value of `key`, else Firestore's, shared when worth it.
 * @param {{ get: Function, set: Function }} sharedCache - the shared cache
 * @param {string} key - the cache key
 * @param {() => Promise<unknown>} readFromFirestore - the read to run on a miss
 * @returns {Promise<unknown>} the value
 */
async function readThroughSharedCache(sharedCache, key, readFromFirestore) {
  const sharedValue = await sharedCache.get(key);
  if (sharedValue !== null && sharedValue !== undefined) return sharedValue;
  const value = await readFromFirestore();
  if (isWorthSharing(value)) await sharedCache.set(key, value);
  return value;
}

/**
 * Missing or empty answers are not shared: a lesson published later would stay hidden until the cache expires.
 * @param {unknown} value - what Firestore returned
 * @returns {boolean} true for a value with content
 */
function isWorthSharing(value) {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  return typeof value !== 'object' || Object.keys(value).length > 0;
}
