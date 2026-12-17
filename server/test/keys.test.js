import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { authHeader, fakeKeyRepository, fakeVerifyIdToken, USER } from './fakes.js';
import { isKey } from '../src/rules/key.rules.js';

const deps = () => ({ verifyIdToken: fakeVerifyIdToken, keyRepository: fakeKeyRepository() });

test('POST /app/v1/keys makes a key once, then returns the same key', async () => {
  const app = await testApp(deps());
  const first = await app.inject({ method: 'POST', url: '/app/v1/keys', headers: authHeader });
  const second = await app.inject({ method: 'POST', url: '/app/v1/keys', headers: authHeader });
  assert.equal(first.statusCode, 200);
  assert.ok(isKey(first.json().key));
  assert.equal(second.json().key, first.json().key);
});

test('POST /app/v1/keys/reset replaces the key', async () => {
  const d = deps();
  const app = await testApp(d);
  const before = (await app.inject({ method: 'POST', url: '/app/v1/keys', headers: authHeader })).json().key;
  const after = (await app.inject({ method: 'POST', url: '/app/v1/keys/reset', headers: authHeader })).json().key;
  assert.notEqual(after, before);
  assert.equal(d.keyRepository.keys.get(USER.uid), after);
});

test('keys need a valid sign-in token', async () => {
  const app = await testApp(deps());
  for (const headers of [{}, { authorization: 'Bearer wrong' }]) {
    const res = await app.inject({ method: 'POST', url: '/app/v1/keys', headers });
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.json(), { error: 'Not signed in.' });
  }
});

test('the web origin gets CORS headers and a 204 preflight; other origins get none', async () => {
  const app = await testApp(deps());
  const preflight = await app.inject({ method: 'OPTIONS', url: '/app/v1/keys', headers: { origin: 'http://localhost:3000' } });
  assert.equal(preflight.statusCode, 204);
  assert.equal(preflight.headers['access-control-allow-origin'], 'http://localhost:3000');
  const stranger = await app.inject({ method: 'POST', url: '/app/v1/keys', headers: { origin: 'https://evil.example', ...authHeader } });
  assert.equal(stranger.headers['access-control-allow-origin'], undefined);
});
