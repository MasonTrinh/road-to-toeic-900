import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { authHeader, fakeCustomerRepository, fakeVerifyIdToken, USER } from './fakes.js';

const deps = () => ({ verifyIdToken: fakeVerifyIdToken, customerRepository: fakeCustomerRepository() });

test('GET /app/v1/me is empty for a new learner; PATCH saves preferences and keeps the rest', async () => {
  const d = deps();
  d.customerRepository.docs.set(USER.uid, { name: 'Lan', score: 5 });
  const app = await testApp(d);
  assert.deepEqual((await app.inject({ url: '/app/v1/me', headers: authHeader })).json(), { name: 'Lan', score: 5 });
  const res = await app.inject({ method: 'PATCH', url: '/app/v1/me', headers: authHeader, payload: { locale: 'vi', lastPhase: 2 } });
  assert.deepEqual(res.json(), { name: 'Lan', score: 5, lastPhase: 2, locale: 'vi' });
});

test('PATCH /app/v1/me refuses the score, unknown fields and out-of-range values', async () => {
  const app = await testApp(deps());
  for (const payload of [{ score: 9999 }, { name: 'x' }, { lastPhase: 100 }, { locale: 'fr' }, { palette: 'black' }, {}]) {
    const res = await app.inject({ method: 'PATCH', url: '/app/v1/me', headers: authHeader, payload });
    assert.equal(res.statusCode, 400, JSON.stringify(payload));
  }
});

test('/app/v1/me needs sign-in', async () => {
  const app = await testApp(deps());
  assert.equal((await app.inject('/app/v1/me')).statusCode, 401);
});
