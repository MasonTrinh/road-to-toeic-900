// After publishing, clears the shared content cache (Upstash Redis) so learners get the new
// content within the browser's 60 seconds instead of waiting for the 7-day expiry.
// Settings: UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN in the repo's .env.local.

import { existsSync } from 'node:fs';
import path from 'node:path';
import { Redis } from '@upstash/redis';
import { redisKeyOf, redisKeysToClear, VOCABULARY_KEY_PREFIX } from '../../packages/shared/contentCache.js';

const ENV_FILE = path.resolve(import.meta.dirname, '../../.env.local');

/** The Upstash client from the environment (and `.env.local`), or null when it is not set up. */
export function contentCacheClientFromEnv(env = loadedEnv()) {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = env;
  return url && token ? new Redis({ url, token }) : null;
}

// A server that started reading Firestore before the publish may write the OLD content into Redis
// after the first delete. A second delete after this pause removes it (decision 0006).
const SECOND_DELETE_AFTER_MS = 5000;

/**
 * Deletes the cached keys of what was just published: `{ slugs, forms }`, twice with a pause between.
 * With `vocabulary: true` it also deletes every vocabulary page key (found with SCAN), because lessons carry words.
 * → `{ status: 'cleared', count }`, `{ status: 'skipped' }` (no client) or `{ status: 'failed', error }`.
 */
export async function clearContentCache(client, published, { sleep = pause } = {}) {
  if (!client) return { status: 'skipped', count: 0 };
  const keys = redisKeysToClear(published);
  if (!keys.length && !published.vocabulary) return { status: 'cleared', count: 0 };
  const round = async () => {
    if (keys.length) await client.del(...keys);
    return keys.length + (published.vocabulary ? await deleteKeysWithPrefix(client, VOCABULARY_KEY_PREFIX) : 0);
  };
  try {
    const count = await round();
    await sleep(SECOND_DELETE_AFTER_MS);
    await round();
    return { status: 'cleared', count };
  } catch (e) {
    return { status: 'failed', count: 0, error: e.message };
  }
}

/**
 * Deletes EVERY content key (lessons, exams, vocabulary), twice with a pause between, like clearContentCache.
 * For the data commands in scripts/commands/, which change Firestore directly and do not know which keys that touches.
 * → the same results as clearContentCache; `count` is the number of keys the first pass deleted.
 */
export async function clearAllContentCache(client, { sleep = pause } = {}) {
  if (!client) return { status: 'skipped', count: 0 };
  try {
    const count = await deleteKeysWithPrefix(client, '');
    await sleep(SECOND_DELETE_AFTER_MS);
    await deleteKeysWithPrefix(client, '');
    return { status: 'cleared', count };
  } catch (e) {
    return { status: 'failed', count: 0, error: e.message };
  }
}

/** For a data command, right after a REAL run: clear the cache and print the outcome (a failure sets a failing exit code). */
export async function clearCacheAfterDirectWrite() {
  reportCacheClear(await clearAllContentCache(contentCacheClientFromEnv()));
}

/** Deletes every content key whose name (after `content:`) starts with `prefix`; '' = all of them. → how many. */
async function deleteKeysWithPrefix(client, prefix) {
  let cursor = '0';
  let count = 0;
  do {
    const [next, keys] = await client.scan(cursor, { match: `${redisKeyOf(prefix)}*`, count: 200 });
    if (keys.length) {
      await client.del(...keys);
      count += keys.length;
    }
    cursor = String(next);
  } while (cursor !== '0');
  return count;
}

/** Prints the outcome for the person publishing; a failed clear sets a failing exit code. */
export function reportCacheClear(result) {
  if (result.status === 'cleared') console.log(`  cache Redis: đã xóa ${result.count} khóa`);
  else if (result.status === 'skipped') console.log('  cache Redis: chưa cấu hình (UPSTASH_REDIS_REST_URL/TOKEN) — bỏ qua');
  else {
    console.error(`✖ KHÔNG xóa được cache Redis: ${result.error}\n  Người học có thể thấy bản cũ tới 7 ngày. Chạy lại lệnh push khi Redis hoạt động.`);
    process.exitCode = 1;
  }
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function loadedEnv() {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
  return process.env;
}
