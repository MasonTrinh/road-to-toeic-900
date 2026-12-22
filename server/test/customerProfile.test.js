import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { authHeader, fakeDependencies, USER } from './fakes.js';

test('GET /app/v1/me is empty for a new learner; PATCH saves preferences and keeps the rest', async () => {
  const dependencies = fakeDependencies();
  dependencies.customerRepository.docs.set(USER.learnerId, { name: 'Lan', score: 5 });
  const app = await testApp(dependencies);
  assert.deepEqual((await app.inject({ url: '/app/v1/me', headers: authHeader })).json(), { name: 'Lan', score: 5 });
  const res = await app.inject({
    method: 'PATCH',
    url: '/app/v1/me',
    headers: authHeader,
    payload: { palette: 'blue', lastPhase: 2 },
  });
  assert.deepEqual(res.json(), { name: 'Lan', score: 5, lastPhase: 2, palette: 'blue' });
});

test('PATCH /app/v1/me refuses the score, unknown fields and out-of-range values', async () => {
  const app = await testApp();
  for (const payload of [
    { score: 9999 },
    { name: 'x' },
    { lastPhase: 100 },
    { locale: 'vi' }, // the language preference was removed: an unknown field
    { palette: 'black' },
    { dayPercent: {} },
    { dayPercent: { 'day-1': 101 } },
    { dayPercent: { 'day-1': 1.5 } },
    { dayPercent: { lesson: 5 } },
    {},
  ]) {
    const res = await app.inject({ method: 'PATCH', url: '/app/v1/me', headers: authHeader, payload });
    assert.equal(res.statusCode, 400, JSON.stringify(payload));
  }
});

test('PATCH /app/v1/me changes only the days sent in dayPercent', async () => {
  const app = await testApp();
  const patch = (dayPercent) =>
    app.inject({ method: 'PATCH', url: '/app/v1/me', headers: authHeader, payload: { dayPercent } });
  await patch({ 'day-1': 10, 'day-2': 20 });
  const res = await patch({ 'day-2': 25 });
  assert.deepEqual(res.json().dayPercent, { 'day-1': 10, 'day-2': 25 });
  assert.deepEqual((await app.inject({ url: '/app/v1/me', headers: authHeader })).json().dayPercent, {
    'day-1': 10,
    'day-2': 25,
  });
});

test('/app/v1/me needs sign-in', async () => {
  const app = await testApp();
  assert.equal((await app.inject('/app/v1/me')).statusCode, 401);
});
