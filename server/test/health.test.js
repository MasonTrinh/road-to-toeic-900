import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';

test('GET /healthz answers ok', async () => {
  const app = await testApp();
  const res = await app.inject({ method: 'GET', url: '/healthz' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { ok: true });
});

test('an unknown path answers 404 in the shared error shape', async () => {
  const app = await testApp();
  const res = await app.inject({ method: 'GET', url: '/nope' });
  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.json(), { error: 'Not found.' });
});
