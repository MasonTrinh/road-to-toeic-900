import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { authHeader, fakeCustomerRepository, fakeProgressRepository, fakeVerifyIdToken, USER } from './fakes.js';

const deps = () => ({ verifyIdToken: fakeVerifyIdToken, progressRepository: fakeProgressRepository(), customerRepository: fakeCustomerRepository() });

test('the score is counted on the server from progress: known lesson words + correct answers, saved words excluded', async () => {
  const d = deps();
  await d.progressRepository.write(USER.uid, [
    { collection: 'vocabulary', id: 'd1-v01', data: { status: 'known' } },
    { collection: 'vocabulary', id: 'd1-v02', data: { status: 'unknown' } },
    { collection: 'vocabulary', id: 'my-agenda', data: { status: 'known' } },
    { collection: 'answers', id: 'q1', data: { correct: true } },
    { collection: 'answers', id: 'q2', data: { correct: false } },
  ]);
  const app = await testApp(d);
  const res = await app.inject({ method: 'POST', url: '/app/v1/customers/me/score', headers: authHeader, payload: { score: 99999 } });
  assert.deepEqual(res.json(), { score: 2 }, 'a score sent by the browser is ignored');
  const doc = d.customerRepository.docs.get(USER.uid);
  assert.equal(doc.name, 'Lan Anh');
  assert.equal(doc.photo, 'https://example.com/me.png');
});

test('GET /app/v1/customers/top is open and sorted', async () => {
  const d = deps();
  d.customerRepository.docs.set('a', { name: 'A', score: 3 });
  d.customerRepository.docs.set('b', { name: 'B', score: 7 });
  d.customerRepository.docs.set('c', { locale: 'vi' });
  const app = await testApp(d);
  assert.deepEqual((await app.inject('/app/v1/customers/top')).json().rows.map((r) => r.uid), ['b', 'a']);
  assert.equal((await app.inject({ method: 'POST', url: '/app/v1/customers/me/score' })).statusCode, 401);
});
