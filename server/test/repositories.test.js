// The real Firestore repositories over a path-keyed stand-in that records each read and write.
// The stand-in applies only `where(field, '==', value)`; it does not sort or page, so the test checks the query asked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FieldPath, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { customerRepository } from '../src/repositories/customerRepository.js';
import { apiKeyRepository } from '../src/repositories/apiKeyRepository.js';
import { progressRepository } from '../src/repositories/progressRepository.js';
import { wordRepository } from '../src/repositories/wordRepository.js';
import { FIRESTORE_BATCH_WRITE_LIMIT } from '../src/rules/progressRules.js';

test('keys: read by learnerId, written with the given createdAt, found by hash', async () => {
  const store = firestore({ 'apiKeys/u1': { keyHash: 'hash-1', createdAt: 'x' } });
  const repository = apiKeyRepository(store.db);
  assert.deepEqual(await repository.readKeyDocumentOfLearner('u1'), { keyHash: 'hash-1', createdAt: 'x' });
  assert.equal(await repository.readKeyDocumentOfLearner('u2'), null);
  await repository.writeKeyHashOfLearner('u2', 'hash-2', '2026-12-19T08:00:00.000Z');
  assert.deepEqual(store.writes, [
    ['set', 'apiKeys/u2', { keyHash: 'hash-2', createdAt: '2026-12-19T08:00:00.000Z' }, undefined],
  ]);
  assert.equal(await repository.findLearnerIdByKeyHash('hash-1'), 'u1');
  assert.deepEqual(store.queries.at(-1), [
    'apiKeys',
    [
      ['where', 'keyHash', '==', 'hash-1'],
      ['limit', 1],
    ],
  ]);
});

test('customers: one doc with its id as uid, a list sorted as asked, a merge that deletes the removed fields', async () => {
  const store = firestore({ 'customer/u1': { name: 'Lan', score: 3 } });
  const repository = customerRepository(store.db);
  assert.deepEqual(await repository.readCustomerDocument('u1'), { uid: 'u1', name: 'Lan', score: 3 });
  assert.equal(await repository.readCustomerDocument('u2'), null);
  assert.deepEqual(await repository.listCustomerDocumentsSortedBy({ orderBy: 'score', direction: 'desc', limit: 10 }), [
    { uid: 'u1', name: 'Lan', score: 3 },
  ]);
  assert.deepEqual(store.queries.at(-1), [
    'customer',
    [
      ['orderBy', 'score', 'desc'],
      ['limit', 10],
    ],
  ]);
  await repository.countCustomerDocumentsSortedBefore({
    orderBy: 'score',
    direction: 'desc',
    value: 3,
    learnerId: 'u1',
  });
  assert.deepEqual(store.queries.at(-1), [
    'customer',
    [
      ['orderBy', 'score', 'desc'],
      ['orderBy', FieldPath.documentId(), 'desc'],
      ['endBefore', 3, 'u1'],
    ],
  ]);
  await repository.mergeCustomerFields('u1', { set: { lastPhase: 3 }, remove: ['palette'] });
  const [, path, data, options] = store.writes[0];
  assert.equal(path, 'customer/u1');
  assert.deepEqual(options, { merge: true });
  assert.equal(data.lastPhase, 3);
  assert.ok(data.palette.isEqual(FieldValue.delete()));
});

test('saved words: progress/{uid}/words/{id}, every write stamped with server time', async () => {
  const store = firestore({ 'progress/u1/words/my-agenda': { word: 'agenda' } });
  const repository = wordRepository(store.db);
  assert.deepEqual(await repository.readSavedWordDocument('u1', 'my-agenda'), { word: 'agenda' });
  assert.equal(await repository.readSavedWordDocument('u1', 'my-never'), null);
  await repository.writeSavedWordDocument('u1', 'my-budget', { word: 'budget' });
  await repository.updateSavedWordFields('u1', 'my-agenda', { deleted: true });
  assert.deepEqual(
    store.writes.map(([kind, path, data]) => [kind, path, Object.keys(data)]),
    [
      ['set', 'progress/u1/words/my-budget', ['word', 'syncedAt']],
      ['update', 'progress/u1/words/my-agenda', ['deleted', 'syncedAt']],
    ],
  );
  assert.ok(store.writes.every(([, , data]) => data.syncedAt.isEqual(FieldValue.serverTimestamp())));
});

test('progress changes: `since` filters by syncedAt; a limited read sorts by (syncedAt, id) and resumes after a doc', async () => {
  const store = firestore({
    'progress/u1/answers/q1': { correct: true, syncedAt: new Timestamp(12, 5) },
    'progress/u1/answers/q2': { correct: false },
  });
  const repository = progressRepository(store.db);
  assert.deepEqual(await repository.readDocumentsChangedSince('u1', 'answers', { since: '10.000000001' }), [
    { id: 'q1', data: { correct: true }, syncedAt: '12.000000005' },
    { id: 'q2', data: { correct: false }, syncedAt: null },
  ]);
  assert.deepEqual(store.queries.at(-1), ['progress/u1/answers', [['where', 'syncedAt', '>', new Timestamp(10, 1)]]]);

  await repository.readDocumentsChangedSince('u1', 'answers', {
    since: '10.000000001',
    after: { syncedAt: '12.000000005', docId: 'q1' },
    limit: 3,
  });
  assert.deepEqual(
    store.queries.at(-1),
    [
      'progress/u1/answers',
      [
        ['orderBy', 'syncedAt'],
        ['orderBy', FieldPath.documentId()],
        ['startAfter', new Timestamp(12, 5), 'q1'],
        ['limit', 3],
      ],
    ],
    '`after` replaces `since`',
  );
});

test('progress writes: merged, stamped, committed in batches of FIRESTORE_BATCH_WRITE_LIMIT', async () => {
  const store = firestore();
  const writes = Array.from({ length: FIRESTORE_BATCH_WRITE_LIMIT + 1 }, (_, i) => ({
    collection: 'vocabulary',
    id: `v${i}`,
    data: { status: 'known' },
  }));
  await progressRepository(store.db).mergeDocuments('u1', writes);
  assert.deepEqual(store.commits, [FIRESTORE_BATCH_WRITE_LIMIT, 1]);
  const [kind, path, data, options] = store.writes[0];
  assert.deepEqual([kind, path, data.status, options], ['set', 'progress/u1/vocabulary/v0', 'known', { merge: true }]);
  assert.ok(data.syncedAt.isEqual(FieldValue.serverTimestamp()));
});

test('progress counts: ids and counts of the docs whose field equals a value', async () => {
  const store = firestore({
    'progress/u1/vocabulary/a': { status: 'known' },
    'progress/u1/vocabulary/b': { status: 'known' },
    'progress/u1/vocabulary/c': { status: 'unknown' },
  });
  const repository = progressRepository(store.db);
  assert.deepEqual(await repository.listDocumentIdsWhereFieldEquals('u1', 'vocabulary', 'status', 'known'), ['a', 'b']);
  assert.deepEqual(store.queries.at(-1), ['progress/u1/vocabulary', [['where', 'status', '==', 'known'], ['select']]]);
  assert.equal(await repository.countDocumentsWhereFieldEquals('u1', 'vocabulary', 'status', 'known'), 2);
});

/** `docs`: path → fields. Records writes `[kind, path, data, options]`, queries `[collectionPath, steps]`, batch sizes. */
function firestore(docs = {}) {
  const store = { writes: [], queries: [], commits: [] };
  const snapshot = (path) => ({
    id: path.split('/').at(-1),
    exists: path in docs,
    data: () => (path in docs ? { ...docs[path] } : undefined),
  });
  const childrenOf = (path) => Object.keys(docs).filter((key) => key.slice(0, key.lastIndexOf('/')) === path);
  const query = (path, steps = []) => {
    const step =
      (name) =>
      (...args) =>
        query(path, [...steps, [name, ...args]]);
    const matches = (key) =>
      steps.every(([name, field, op, value]) => name !== 'where' || op !== '==' || docs[key][field] === value);
    const found = () => childrenOf(path).filter(matches);
    return {
      where: step('where'),
      orderBy: step('orderBy'),
      startAfter: step('startAfter'),
      endBefore: step('endBefore'),
      limit: step('limit'),
      select: step('select'),
      async get() {
        store.queries.push([path, steps]);
        const snapshots = found().map(snapshot);
        return { docs: snapshots, empty: snapshots.length === 0 };
      },
      count: () => ({
        get: async () => {
          store.queries.push([path, steps]);
          return { data: () => ({ count: found().length }) };
        },
      }),
    };
  };
  const doc = (path) => ({
    path,
    get: async () => snapshot(path),
    set: async (data, options) => {
      store.writes.push(['set', path, data, options]);
    },
    update: async (data) => {
      store.writes.push(['update', path, data]);
    },
    collection: (name) => collection(`${path}/${name}`),
  });
  const collection = (path) => ({ ...query(path), doc: (id) => doc(`${path}/${id}`) });
  const batch = () => {
    let size = 0;
    return {
      set: (ref, data, options) => {
        size += 1;
        store.writes.push(['set', ref.path, data, options]);
      },
      commit: async () => {
        store.commits.push(size);
      },
    };
  };
  store.db = () => ({ collection, doc, batch });
  return store;
}
