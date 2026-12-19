import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRedisSharedCache } from '../src/integrations/redis.js';
import { NO_SHARED_CACHE } from '../src/utils/noSharedCache.js';

/** Stand-in for the Upstash client: records calls, can fail or hang. */
function fakeClient({ stored = null, fail = false, hang = false } = {}) {
  const calls = [];
  const act = (call) => {
    calls.push(call);
    if (fail) throw new Error('quota');
    return hang ? new Promise(() => {}) : null;
  };
  return {
    calls,
    async get(key) {
      act(['get', key]);
      return stored;
    },
    async set(key, value, options) {
      act(['set', key, value, options]);
    },
  };
}

test('ACC6: without Upstash settings there is no shared cache (the server behaves as before)', async () => {
  assert.equal(createRedisSharedCache({ url: '', token: '' }), NO_SHARED_CACHE);
  assert.equal(createRedisSharedCache({ url: 'https://x', token: '' }), NO_SHARED_CACHE);
  await NO_SHARED_CACHE.set('days', [{ slug: 'day-1' }]);
  assert.equal(await NO_SHARED_CACHE.get('days'), null);
});

test('get asks for content:<key>; a missing key is null', async () => {
  const client = fakeClient({ stored: { a: 1 } });
  assert.deepEqual(await createRedisSharedCache({ client }).get('days'), { a: 1 });
  assert.deepEqual(client.calls[0], ['get', 'content:days']);
  assert.equal(await createRedisSharedCache({ client: fakeClient() }).get('days'), null);
});

test('set stores under content:<key> with a 7-day expiry', async () => {
  const client = fakeClient();
  await createRedisSharedCache({ client }).set('exam/ets-1', { form: 'ets-1' });
  assert.deepEqual(client.calls[0], ['set', 'content:exam/ets-1', { form: 'ets-1' }, { ex: 604800 }]);
});

test('ACC7: a value over the size limit is not written', async () => {
  const client = fakeClient();
  await createRedisSharedCache({ client, maxValueBytes: 20 }).set('day/big', { text: 'x'.repeat(100) });
  assert.equal(client.calls.length, 0);
});

test('a Redis error or a hang reads as a miss and never throws', async () => {
  const failing = createRedisSharedCache({ client: fakeClient({ fail: true }) });
  assert.equal(await failing.get('days'), null);
  await failing.set('days', [1]);
  const hanging = createRedisSharedCache({ client: fakeClient({ hang: true }), timeoutMs: 20 });
  assert.equal(await hanging.get('days'), null);
  await hanging.set('days', [1]);
});
