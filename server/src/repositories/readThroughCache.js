// Two cache levels in front of a Firestore read, for data every learner reads alike (content):
// this instance's memory for `maxAgeMs` → the cache shared by all server instances (integrations/redis.js) → Firestore.

import { NO_SHARED_CACHE } from '../utils/noSharedCache.js';

/** `read(key, readFromFirestore)`: the cached value, else what `readFromFirestore()` gives, which is then cached. */
export function createReadThroughCache({ maxAgeMs, now, sharedCache = NO_SHARED_CACHE }) {
  const memoryCache = new Map(); // key → { storedAt, value }

  return async function read(key, readFromFirestore) {
    const memoryEntry = memoryCache.get(key);
    if (memoryEntry && now() - memoryEntry.storedAt < maxAgeMs) return memoryEntry.value;
    const value = await readThroughSharedCache(sharedCache, key, readFromFirestore);
    memoryCache.set(key, { storedAt: now(), value });
    return value;
  };
}

async function readThroughSharedCache(sharedCache, key, readFromFirestore) {
  const sharedValue = await sharedCache.get(key);
  if (sharedValue !== null && sharedValue !== undefined) return sharedValue;
  const value = await readFromFirestore();
  if (isWorthSharing(value)) await sharedCache.set(key, value);
  return value;
}

// Missing or empty answers are not shared: a lesson published later would stay hidden until the cache expires.
function isWorthSharing(value) {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  return typeof value !== 'object' || Object.keys(value).length > 0;
}
