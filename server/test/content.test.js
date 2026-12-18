import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { fakeContentRepository } from './fakes.js';
import { contentRepository } from '../src/repositories/content.repository.js';

const app = () => testApp({ contentRepository: fakeContentRepository() });

test('content routes answer without sign-in', async () => {
  const a = await app();
  assert.deepEqual((await a.inject('/app/v1/days')).json(), { days: [{ slug: 'day-1', title: 'Day 1' }] });
  assert.deepEqual(Object.keys((await a.inject('/app/v1/days/day-1/bundle')).json()), ['day', 'vocabulary']);
  assert.equal((await a.inject('/app/v1/exams')).json().exams.length, 1);
  const agenda = { id: 'd1-v01', word: 'agenda', pos: null, ipa: {}, meaningVi: null, voice: null };
  assert.deepEqual((await a.inject('/app/v1/vocabulary')).json(), { words: [agenda], next: null });
  assert.deepEqual((await a.inject('/app/v1/vocabulary/by-ids?ids=d1-v01&ids=x')).json(), { words: [agenda] });
  assert.deepEqual((await a.inject('/app/v1/vocabulary/find?text=Agenda')).json(), { word: agenda });
});

test('missing lesson or test is 404; a bad slug is 400', async () => {
  const a = await app();
  assert.equal((await a.inject('/app/v1/days/nope/bundle')).statusCode, 404);
  assert.equal((await a.inject('/app/v1/exams/nope')).statusCode, 404);
  assert.equal((await a.inject('/app/v1/days/a.b/bundle')).statusCode, 400);
  assert.equal((await a.inject('/app/v1/vocabulary/by-ids')).statusCode, 400);
});

test('ETag: same content twice gives 304 with no body', async () => {
  const a = await app();
  const first = await a.inject('/app/v1/exams/ets-1');
  assert.ok(first.headers.etag);
  assert.match(first.headers['cache-control'], /max-age=60/);
  const again = await a.inject({ url: '/app/v1/exams/ets-1', headers: { 'if-none-match': first.headers.etag } });
  assert.equal(again.statusCode, 304);
  assert.equal(again.body, '');
});

test('a large answer is gzip-compressed when the client accepts it', async () => {
  const a = await app();
  const plain = await a.inject('/app/v1/exams/ets-1');
  const zipped = await a.inject({ url: '/app/v1/exams/ets-1', headers: { 'accept-encoding': 'gzip' } });
  assert.equal(zipped.headers['content-encoding'], 'gzip');
  assert.ok(zipped.rawPayload.length < plain.rawPayload.length / 5, `${zipped.rawPayload.length} vs ${plain.rawPayload.length}`);
});

test('the content repository keeps a read in memory for the cache time', async () => {
  let reads = 0;
  let now = 0;
  const db = () => ({ collection: () => ({ get: async () => { reads += 1; return { docs: [{ data: () => ({ slug: 'd' }) }] }; } }) });
  const repo = contentRepository(db, { maxAgeMs: 60_000, now: () => now });
  await repo.listDays();
  await repo.listDays();
  assert.equal(reads, 1);
  now = 61_000;
  await repo.listDays();
  assert.equal(reads, 2);
});
