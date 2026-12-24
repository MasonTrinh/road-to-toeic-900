import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { authHeader, fakeDependencies, NOW, USER } from './fakes.js';

test('the score is counted on the server from progress: known lesson words + correct answers, saved words excluded', async () => {
  const dependencies = fakeDependencies();
  await dependencies.progressRepository.mergeDocuments(USER.learnerId, [
    { collection: 'vocabulary', id: 'd1-v01', data: { status: 'known' } },
    { collection: 'vocabulary', id: 'd1-v02', data: { status: 'unknown' } },
    { collection: 'vocabulary', id: 'my-agenda', data: { status: 'known' } },
    { collection: 'answers', id: 'q1', data: { correct: true } },
    { collection: 'answers', id: 'q2', data: { correct: false } },
  ]);
  const app = await testApp(dependencies);
  const res = await app.inject({
    method: 'POST',
    url: `/app/v1/customers/${USER.learnerId}/score`,
    headers: authHeader,
    payload: { score: 99999 },
  });
  assert.deepEqual(res.json(), { score: 2, rank: 1 }, 'a score sent by the browser is ignored');
  const doc = dependencies.customerRepository.docs.get(USER.learnerId);
  assert.equal(doc.name, 'Lan Anh');
  assert.equal(doc.photo, 'https://example.com/me.png');
  assert.equal(doc.updatedAt, NOW);
});

test('publishing answers the rank among all customers, also below the rows the board shows', async () => {
  const dependencies = fakeDependencies();
  for (const [index, id] of ['a', 'b', 'c', 'd'].entries())
    dependencies.customerRepository.docs.set(id, { name: id, score: index + 1 });
  dependencies.customerRepository.docs.set('preferences-only', { palette: 'blue' });
  const app = await testApp(dependencies);
  const published = await app.inject({
    method: 'POST',
    url: `/app/v1/customers/${USER.learnerId}/score`,
    headers: authHeader,
  });
  assert.deepEqual(published.json(), { score: 0, rank: 5 });
  assert.deepEqual(
    (await app.inject('/app/v1/customers/top')).json().rows.map((r) => r.uid),
    ['d', 'c', 'b'],
  );
});

test('GET /app/v1/customers/top is open and sorted', async () => {
  const dependencies = fakeDependencies();
  dependencies.customerRepository.docs.set('a', { name: 'A', score: 3 });
  dependencies.customerRepository.docs.set('b', { name: 'B', score: 7 });
  dependencies.customerRepository.docs.set('c', { palette: 'blue' });
  const app = await testApp(dependencies);
  assert.deepEqual(
    (await app.inject('/app/v1/customers/top')).json().rows.map((r) => r.uid),
    ['b', 'a'],
  );
  assert.equal(
    (await app.inject({ method: 'POST', url: `/app/v1/customers/${USER.learnerId}/score` })).statusCode,
    401,
  );
});
