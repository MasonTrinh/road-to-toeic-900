import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { fakeContentRepository, fakeSharedCache } from './fakes.js';
import { contentRepository } from '../src/repositories/contentRepository.js';
import { createRedisSharedCache } from '../src/integrations/redis.js';
import { listExamSummaries } from '../src/services/content/listExamSummaries.js';

const app = () => testApp();

test('content routes answer without sign-in', async () => {
  const a = await app();
  assert.deepEqual((await a.inject('/app/v1/days')).json(), { days: [{ slug: 'day-1', title: 'Day 1' }] });
  assert.deepEqual(Object.keys((await a.inject('/app/v1/days/day-1/bundle')).json()), ['day', 'vocabulary']);
  assert.equal((await a.inject('/app/v1/exams')).json().exams.length, 1);
  const agenda = { id: 'd1-v01', word: 'agenda', pos: null, ipa: {}, meaningVi: null, voice: null };
  assert.deepEqual((await a.inject('/app/v1/vocabulary?limit=1')).json(), { words: [agenda], next: 'd1-v01' });
  assert.deepEqual((await a.inject('/app/v1/vocabulary/by-ids?ids=d1-v01&ids=x')).json(), { words: [agenda] });
  assert.deepEqual((await a.inject('/app/v1/vocabulary/find?text=Agenda')).json(), { word: agenda });
});

test('the list of tests has counts and times, and no question of any test', async () => {
  const response = await (await app()).inject('/app/v1/exam-summaries');
  assert.equal(response.statusCode, 200);
  assert.match(response.headers['cache-control'], /max-age=60/);
  const { exams } = response.json();
  assert.deepEqual(
    exams.map(({ id, title, year, total, seconds }) => ({ id, title, year, total, seconds })),
    [{ id: 'ets-2', title: 'Test 2', year: 2024, total: 1, seconds: 45 }],
    'a paper of the old shape is left out',
  );
  assert.doesNotMatch(response.body, /secret|answer/);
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
  assert.ok(
    zipped.rawPayload.length < plain.rawPayload.length / 5,
    `${zipped.rawPayload.length} vs ${plain.rawPayload.length}`,
  );
});

test('the content repository keeps a read in memory for the cache time', async () => {
  let reads = 0;
  let now = 0;
  const db = () => ({
    collection: () => ({
      get: async () => {
        reads += 1;
        return { docs: [{ data: () => ({ slug: 'd' }) }] };
      },
    }),
  });
  const repository = contentRepository(db, { maxAgeMs: 60_000, now: () => now });
  await repository.listDayDocuments();
  await repository.listDayDocuments();
  assert.equal(reads, 1);
  now = 61_000;
  await repository.listDayDocuments();
  assert.equal(reads, 2);
});

// --- Redis as the second cache (shared by every server instance) ---

function countingDb(docs) {
  const counter = { reads: 0 };
  const db = () => ({
    collection: () => ({
      get: async () => {
        counter.reads += 1;
        return { docs: docs.map((documentData) => ({ data: () => documentData })) };
      },
    }),
  });
  return { db, counter };
}

test('ACC1: a value already in the shared cache is not read from Firestore', async () => {
  const { db, counter } = countingDb([{ slug: 'from-firestore' }]);
  const cache = fakeSharedCache(new Map([['days', [{ slug: 'from-redis' }]]]));
  const repository = contentRepository(db, { cache });
  assert.deepEqual(await repository.listDayDocuments(), [{ slug: 'from-redis' }]);
  assert.equal(counter.reads, 0);
});

test('ACC2: a miss reads Firestore once and fills the shared cache for the next instance', async () => {
  const { db, counter } = countingDb([{ slug: 'd' }]);
  const cache = fakeSharedCache();
  await contentRepository(db, { cache }).listDayDocuments();
  assert.equal(counter.reads, 1);
  assert.deepEqual(cache.store.get('days'), [{ slug: 'd' }]);
  const second = contentRepository(db, { cache }); // new instance: empty memory
  assert.deepEqual(await second.listDayDocuments(), [{ slug: 'd' }]);
  assert.equal(counter.reads, 1);
});

const brokenRedis = () =>
  createRedisSharedCache({
    client: {
      async get() {
        throw new Error('quota');
      },
      async set() {
        throw new Error('quota');
      },
    },
  });

test('the list of tests fits the shared cache although the papers do not: a new instance reads no paper', async () => {
  const bigPaper = {
    form: 'big',
    no: 1,
    schemaVersion: 2,
    sets: [{ questions: [{ id: 'q', no: 101, part: 5, answer: 'A', stem: 'x'.repeat(2_000_000) }] }],
  };
  const { db, counter } = countingDb([bigPaper]);
  const store = new Map();
  const client = {
    get: async (key) => store.get(key) ?? null,
    set: async (key, value) => store.set(key, value),
  };
  const newInstance = () => ({
    contentRepository: contentRepository(db, { cache: createRedisSharedCache({ client }) }),
  });
  const first = await listExamSummaries(newInstance());
  assert.deepEqual(await listExamSummaries(newInstance()), first);
  assert.equal(counter.reads, 1);
  assert.deepEqual([...store.keys()], ['content:exam-summaries'], 'push-exam clears this key');
});

test('ACC3: Redis failing on read still answers from Firestore', async () => {
  const { db, counter } = countingDb([{ slug: 'd' }]);
  assert.deepEqual(await contentRepository(db, { cache: brokenRedis() }).listDayDocuments(), [{ slug: 'd' }]);
  assert.equal(counter.reads, 1);
});

test('ACC4: Redis failing on write still answers, and the next read in memory costs nothing', async () => {
  const { db, counter } = countingDb([{ slug: 'd' }]);
  const repository = contentRepository(db, { cache: brokenRedis() });
  await repository.listDayDocuments();
  assert.deepEqual(await repository.listDayDocuments(), [{ slug: 'd' }]);
  assert.equal(counter.reads, 1);
});

test('ACC5: a missing lesson (404) or an empty answer is never stored in the shared cache', async () => {
  const cache = fakeSharedCache();
  const missingDoc = () => ({
    collection: () => ({
      doc: () => ({
        get: async () => ({ exists: false, data: () => undefined }),
        collection: () => ({ get: async () => ({ forEach() {} }) }),
      }),
    }),
  });
  assert.equal(await contentRepository(missingDoc, { cache }).readBundleDocument('nope'), null);
  const { db } = countingDb([]);
  assert.deepEqual(await contentRepository(db, { cache }).listDayDocuments(), []);
  assert.equal(cache.store.size, 0);
});

// --- gaps found by the refactor survey (2026-12-19) ---

test('a lesson from before bundles is served from its old documents', async () => {
  const res = await (await app()).inject('/app/v1/days/day-old/bundle');
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { day: { slug: 'day-old' }, vocabulary: { items: [1] } });
});

test('vocabulary pages: `next` is the last id of a full page, null after the last page', async () => {
  const a = await app();
  const ids = async (query) => (await a.inject(`/app/v1/vocabulary${query}`)).json();
  assert.deepEqual((await ids('')).next, null, 'the default page holds all three words');
  const first = await ids('?limit=2');
  assert.deepEqual([first.words.map((w) => w.id), first.next], [['d1-v01', 'd1-v02'], 'd1-v02']);
  const second = await ids('?limit=2&after=d1-v02');
  assert.deepEqual([second.words.map((w) => w.id), second.next], [['d1-v03'], null]);
});

test('an unexpected failure is a 500 with a generic message; the detail stays in the log', async () => {
  const contentRepository = {
    ...fakeContentRepository(),
    async listDayDocuments() {
      throw new Error('Firestore quota exceeded');
    },
  };
  const res = await (await testApp({ contentRepository })).inject('/app/v1/days');
  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.json(), { error: 'Server error.' });
});
