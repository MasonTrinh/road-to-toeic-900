import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { authHeader, fakeDependencies, USER } from './fakes.js';
import { docsFor } from '../../packages/shared/progress/shape.js';
import { EMPTY, mergeDay } from '../../packages/shared/progress/merge.js';

test('a push from one device comes back as the same flat store on another, and the cursor skips it next time', async () => {
  const app = await testApp();
  const local = {
    ...EMPTY,
    vocab: { 'd1-v01': 'known' },
    star: { 'd1-v01': true },
    listen: { q1: { picked: 'B', correct: true, tries: 1 } },
    at: {
      'vocab/d1-v01': '2026-12-17T01:00:00.000Z',
      'star/d1-v01': '2026-12-17T01:00:00.000Z',
      'listen/q1': '2026-12-17T01:01:00.000Z',
    },
    updatedAt: '2026-12-17T01:01:00.000Z',
  };
  const writes = docsFor(local, ['vocab/d1-v01', 'star/d1-v01', 'listen/q1']);
  const pushed = await app.inject({
    method: 'POST',
    url: '/app/v1/progress/batch',
    headers: authHeader,
    payload: { writes },
  });
  assert.deepEqual(pushed.json(), { written: 2 });

  const pulled = (await app.inject({ url: '/app/v1/progress/changes', headers: authHeader })).json();
  const merged = mergeDay(EMPTY, pulled.state);
  assert.equal(merged.vocab['d1-v01'], 'known');
  assert.equal(merged.star['d1-v01'], true);
  assert.equal(merged.listen.q1.correct, true);
  assert.match(pulled.cursor, /^\d+\.\d{9}$/);

  const next = (
    await app.inject({ url: `/app/v1/progress/changes?since=${pulled.cursor}`, headers: authHeader })
  ).json();
  assert.deepEqual(next.state.vocab, {});
  assert.deepEqual(next.state.listen, {});
});

test('a client syncedAt is dropped; the server time is used', async () => {
  const dependencies = fakeDependencies();
  const app = await testApp(dependencies);
  await app.inject({
    method: 'POST',
    url: '/app/v1/progress/batch',
    headers: authHeader,
    payload: { writes: [{ collection: 'vocabulary', id: 'd1-v02', data: { status: 'unknown', syncedAt: 'fake' } }] },
  });
  assert.equal(
    typeof dependencies.progressRepository.docs.get(`${USER.learnerId}/vocabulary/d1-v02`).syncedAt,
    'number',
  );
});

test('batch refuses unknown collections, ids with a slash, more than 400 writes, and no sign-in', async () => {
  const app = await testApp();
  const post = (payload, headers = authHeader) =>
    app.inject({ method: 'POST', url: '/app/v1/progress/batch', headers, payload });
  assert.equal((await post({ writes: [{ collection: 'customer', id: 'x', data: {} }] })).statusCode, 400);
  assert.equal((await post({ writes: [{ collection: 'vocabulary', id: 'a/b', data: {} }] })).statusCode, 400);
  assert.equal(
    (
      await post({
        writes: Array.from({ length: 401 }, (_, i) => ({ collection: 'vocabulary', id: `v${i}`, data: {} })),
      })
    ).statusCode,
    400,
  );
  assert.equal((await post({ writes: [] }, {})).statusCode, 401);
  assert.equal((await app.inject({ url: '/app/v1/progress/changes?since=abc', headers: authHeader })).statusCode, 400);
});
