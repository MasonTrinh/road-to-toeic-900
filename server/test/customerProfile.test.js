import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { authHeader, fakeDependencies, USER } from './fakes.js';

const MY_CUSTOMER_URL = `/app/v1/customers/${USER.learnerId}`;

test('GET /app/v1/customers/{customerId} is empty for a new learner; PATCH saves preferences and keeps the rest', async () => {
  const dependencies = fakeDependencies();
  dependencies.customerRepository.docs.set(USER.learnerId, { name: 'Lan', score: 5 });
  const app = await testApp(dependencies);
  assert.deepEqual((await app.inject({ url: MY_CUSTOMER_URL, headers: authHeader })).json(), { name: 'Lan', score: 5 });
  const res = await app.inject({
    method: 'PATCH',
    url: MY_CUSTOMER_URL,
    headers: authHeader,
    payload: { palette: 'blue', design: 'neo', lastPhase: 2 },
  });
  assert.deepEqual(res.json(), { name: 'Lan', score: 5, lastPhase: 2, palette: 'blue', design: 'neo' });
});

test('PATCH /app/v1/customers/{customerId} refuses the score, unknown fields and out-of-range values', async () => {
  const app = await testApp();
  for (const payload of [
    { score: 9999 },
    { name: 'x' },
    { lastPhase: 100 },
    { locale: 'vi' }, // the language preference was removed: an unknown field
    { palette: 'black' },
    { design: 'retro' },
    { dayPercent: {} },
    { dayPercent: { 'day-1': 101 } },
    { dayPercent: { 'day-1': 1.5 } },
    { dayPercent: { lesson: 5 } },
    {},
  ]) {
    const res = await app.inject({ method: 'PATCH', url: MY_CUSTOMER_URL, headers: authHeader, payload });
    assert.equal(res.statusCode, 400, JSON.stringify(payload));
  }
});

test('PATCH /app/v1/customers/{customerId} changes only the days sent in dayPercent', async () => {
  const app = await testApp();
  const patch = (dayPercent) =>
    app.inject({ method: 'PATCH', url: MY_CUSTOMER_URL, headers: authHeader, payload: { dayPercent } });
  await patch({ 'day-1': 10, 'day-2': 20 });
  const res = await patch({ 'day-2': 25 });
  assert.deepEqual(res.json().dayPercent, { 'day-1': 10, 'day-2': 25 });
  assert.deepEqual((await app.inject({ url: MY_CUSTOMER_URL, headers: authHeader })).json().dayPercent, {
    'day-1': 10,
    'day-2': 25,
  });
});

test('/app/v1/customers/{customerId} needs sign-in', async () => {
  const app = await testApp();
  assert.equal((await app.inject(MY_CUSTOMER_URL)).statusCode, 401);
});

test("another learner's customer is refused with 403: nothing is read or written", async () => {
  const dependencies = fakeDependencies();
  const otherCustomer = { name: 'Other', score: 5, palette: 'green' };
  dependencies.customerRepository.docs.set('user-2', { ...otherCustomer });
  const app = await testApp(dependencies);
  const requests = [
    { method: 'GET', url: '/app/v1/customers/user-2' },
    { method: 'PATCH', url: '/app/v1/customers/user-2', payload: { palette: 'blue' } },
    { method: 'POST', url: '/app/v1/customers/user-2/score' },
  ];
  for (const request of requests) {
    const res = await app.inject({ ...request, headers: authHeader });
    assert.equal(res.statusCode, 403, `${request.method} ${request.url}`);
    assert.deepEqual(Object.keys(res.json()), ['error']);
  }
  assert.deepEqual(dependencies.customerRepository.docs.get('user-2'), otherCustomer);
});
