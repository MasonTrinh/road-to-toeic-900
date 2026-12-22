import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { testApp } from './helpers.js';
import { authHeader, fakeDependencies, NOW, USER } from './fakes.js';
import { hashApiKey, isWellFormedApiKey } from '../src/rules/apiKeyRules.js';

test('POST /app/v1/keys shows a new key once: only its hash is stored, a second call is 409', async () => {
  const dependencies = fakeDependencies();
  const app = await testApp(dependencies);
  const first = await app.inject({ method: 'POST', url: '/app/v1/keys', headers: authHeader });
  assert.equal(first.statusCode, 200);
  const { key } = first.json();
  assert.ok(isWellFormedApiKey(key));
  assert.deepEqual(dependencies.apiKeyRepository.docs.get(USER.learnerId), {
    keyHash: hashApiKey(key),
    createdAt: NOW,
  });
  const second = await app.inject({ method: 'POST', url: '/app/v1/keys', headers: authHeader });
  assert.equal(second.statusCode, 409, 'an existing key is never replaced without asking for a reset');
  assert.deepEqual(Object.keys(second.json()), ['error']);
  assert.equal(dependencies.apiKeyRepository.docs.get(USER.learnerId).keyHash, hashApiKey(key));
});

test('GET /app/v1/keys says whether there is a key and since when, never the key or its hash', async () => {
  const app = await testApp();
  const status = async () => (await app.inject({ url: '/app/v1/keys', headers: authHeader })).json();
  assert.deepEqual(await status(), { hasKey: false, createdAt: null });
  await app.inject({ method: 'POST', url: '/app/v1/keys', headers: authHeader });
  assert.deepEqual(await status(), { hasKey: true, createdAt: NOW });
});

test('POST /app/v1/keys/reset replaces the key: the new one works, the old one is refused', async () => {
  const app = await testApp();
  const before = (await app.inject({ method: 'POST', url: '/app/v1/keys', headers: authHeader })).json().key;
  const after = (await app.inject({ method: 'POST', url: '/app/v1/keys/reset', headers: authHeader })).json().key;
  assert.notEqual(after, before);
  const useKey = async (key) =>
    (await app.inject({ url: '/public/v1/words/my-hello', headers: { 'x-api-key': key } })).statusCode;
  assert.equal(await useKey(after), 200);
  assert.equal(await useKey(before), 401);
});

test('the stored hash is SHA-256 in hex: scripts/commands/hash-api-keys writes the same', () => {
  const key = `rt_${'a'.repeat(43)}`;
  assert.equal(hashApiKey(key), createHash('sha256').update(key).digest('hex'));
});

test('keys need a valid sign-in token', async () => {
  const app = await testApp();
  for (const headers of [{}, { authorization: 'Bearer wrong' }]) {
    const res = await app.inject({ method: 'POST', url: '/app/v1/keys', headers });
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.json(), { error: 'Not signed in.' });
  }
});

test('the web origin gets CORS headers and a 204 preflight; other origins get none', async () => {
  const app = await testApp();
  const preflight = await app.inject({
    method: 'OPTIONS',
    url: '/app/v1/keys',
    headers: { origin: 'http://localhost:3000' },
  });
  assert.equal(preflight.statusCode, 204);
  assert.equal(preflight.headers['access-control-allow-origin'], 'http://localhost:3000');
  const stranger = await app.inject({
    method: 'POST',
    url: '/app/v1/keys',
    headers: { origin: 'https://evil.example', ...authHeader },
  });
  assert.equal(stranger.headers['access-control-allow-origin'], undefined);
});
