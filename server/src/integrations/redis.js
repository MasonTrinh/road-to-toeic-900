// The content cache shared by every server instance (Upstash Redis, official client).
// Without a URL or token it is NO_SHARED_CACHE (holds nothing), so the server then works exactly as without Redis.
// Every failure reads as "not cached": Redis down or out of quota must never break a request.

import { Redis } from '@upstash/redis';
import { CONTENT_CACHE_TTL_SECONDS, redisKeyOf } from '../../../packages/shared/contentCache.js';
import { NO_SHARED_CACHE } from '../utils/noSharedCache.js';

// PROVISIONAL: Upstash's real limit for one value is not checked yet; a bundle can be ~900 KB.
const MAX_VALUE_BYTES = 1_000_000;
const TIMEOUT_MS = 2000;

/**
 * The content cache shared by every server instance (Upstash Redis). Every failure reads as "not cached".
 * @param {object} options
 * @param {string} [options.url] - UPSTASH_REDIS_REST_URL
 * @param {string} [options.token] - UPSTASH_REDIS_REST_TOKEN
 * @param {object | null} [options.client] - a stand-in Upstash client, for tests
 * @param {number} [options.maxValueBytes] - larger values are not cached
 * @param {number} [options.timeoutMs] - a slower call counts as failed
 * @returns {{ get: Function, set: Function }} the cache; NO_SHARED_CACHE without a URL or token
 */
export function createRedisSharedCache({
  url,
  token,
  client = null,
  maxValueBytes = MAX_VALUE_BYTES,
  timeoutMs = TIMEOUT_MS,
}) {
  if (!client && (!url || !token)) return NO_SHARED_CACHE;
  const redis = client || new Redis({ url, token, retry: { retries: 1 } });

  return {
    /**
     * The cached value of a key, or null when it is missing or Redis fails or is slow.
     * @param {string} key - the content key, e.g. "days" (stored as `content:<key>`)
     * @returns {Promise<unknown | null>} the value as it was set
     */
    async get(key) {
      try {
        return (await withTimeout(redis.get(redisKeyOf(key)), timeoutMs)) ?? null; // the client parses the JSON
      } catch (error) {
        console.warn(`[redis] không đọc được ${key}:`, error.message);
        return null;
      }
    },

    /**
     * Caches a value for `ttlSeconds`. Too large a value, or a Redis failure, is only logged.
     * @param {string} key - the content key
     * @param {unknown} value - any JSON value
     * @param {number} [ttlSeconds] - lifetime; the content lifetime by default (the theme asks for a shorter one)
     * @returns {Promise<void>}
     */
    async set(key, value, ttlSeconds = CONTENT_CACHE_TTL_SECONDS) {
      try {
        const size = Buffer.byteLength(JSON.stringify(value));
        if (size > maxValueBytes) {
          console.warn(`[redis] ${key} nặng ${size} byte, quá giới hạn ${maxValueBytes} — không cache`);
          return;
        }
        await withTimeout(redis.set(redisKeyOf(key), value, { ex: ttlSeconds }), timeoutMs);
      } catch (error) {
        console.warn(`[redis] không ghi được ${key}:`, error.message);
      }
    },
  };
}

/**
 * A promise that rejects when `promise` takes longer than `timeoutMs`.
 * @param {Promise<T>} promise - the call to wait for
 * @param {number} timeoutMs - how long to wait
 * @returns {Promise<T>} its result, or a rejection after the timeout
 * @template T
 */
function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`quá ${timeoutMs}ms`)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
