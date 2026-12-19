import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { testApp } from './helpers.js';
import { authHeader, fakeProgressRepository, USER } from './fakes.js';

const setup = async () => {
  const progressRepository = fakeProgressRepository();
  const app = await testApp({ progressRepository });
  const write = (writes) => progressRepository.mergeDocuments(USER.learnerId, writes);
  const get = async (query = '') => app.inject({ url: `/app/v1/progress/changes${query}`, headers: authHeader });
  return { app, progressRepository, write, get };
};
const vocab = (id) => ({
  collection: 'vocabulary',
  id,
  data: { status: 'known', updatedAt: '2026-12-17T01:00:00.000Z' },
});
const idsOf = (state) =>
  Object.keys(state.vocab).concat(Object.keys(state.listen), Object.keys(state.word), Object.keys(state.dictation));

/** Follows `page` tokens from the first call; returns every answer. */
async function walk(get, limit, firstQuery = '') {
  const answers = [];
  let query = `?limit=${limit}${firstQuery}`;
  for (let i = 0; i < 20; i += 1) {
    const answer = (await get(query)).json();
    answers.push(answer);
    if (!answer.more) return answers;
    query = `?limit=${limit}&page=${answer.page}`;
  }
  throw new Error('the walk did not end');
}

test("C1: without limit the answer is today's: all docs, one old-format cursor, no paging fields", async () => {
  const { write, get } = await setup();
  await write(['a', 'b', 'c', 'd', 'e'].map(vocab));
  const answer = (await get()).json();
  assert.deepEqual(Object.keys(answer).sort(), ['cursor', 'state']);
  assert.equal(Object.keys(answer.state.vocab).length, 5);
  assert.match(answer.cursor, /^\d+\.\d{9}$/);
});

test('C2: limit=2 over 5 docs gives pages of 2, 2, 1; page token on the first two, cursor only on the last', async () => {
  const { write, get } = await setup();
  for (const id of ['a', 'b', 'c', 'd', 'e']) await write([vocab(id)]);
  const pages = await walk(get, 2);
  assert.deepEqual(
    pages.map((p) => Object.keys(p.state.vocab).length),
    [2, 2, 1],
  );
  assert.deepEqual(
    pages.map((p) => p.more),
    [true, true, false],
  );
  assert.deepEqual(
    pages.map((p) => 'page' in p),
    [true, true, false],
  );
  assert.deepEqual(
    pages.map((p) => 'cursor' in p),
    [false, false, true],
  );
  assert.deepEqual(pages.flatMap((p) => Object.keys(p.state.vocab)).sort(), ['a', 'b', 'c', 'd', 'e']);
});

test('C3: 450 docs written at the same server time are all returned once, in pages of 200, 200, 50', async () => {
  const { write, get } = await setup();
  await write(Array.from({ length: 450 }, (_, i) => vocab(`w${String(i).padStart(3, '0')}`)));
  const pages = await walk(get, 200);
  assert.deepEqual(
    pages.map((p) => Object.keys(p.state.vocab).length),
    [200, 200, 50],
  );
  const ids = pages.flatMap((p) => Object.keys(p.state.vocab));
  assert.equal(new Set(ids).size, 450);
});

test('C4: one write across all collections is walked in collection order, every doc once', async () => {
  const { write, get } = await setup();
  await write([
    ...['v1', 'v2', 'v3'].map(vocab),
    ...['w1', 'w2', 'w3'].map((id) => ({
      collection: 'words',
      id,
      data: { word: id, deleted: false, updatedAt: 'x' },
    })),
    ...['q1', 'q2', 'q3'].map((id) => ({
      collection: 'answers',
      id,
      data: { picked: 'A', correct: true, tries: 1, updatedAt: 'x' },
    })),
    ...['t1', 't2'].map((id) => ({ collection: 'dictation', id, data: { lines: ['x'], updatedAt: 'x' } })),
    { collection: 'exams', id: 'e1', data: { attempt: { id: 'e1' }, updatedAt: 'x' } },
  ]);
  const pages = await walk(get, 4);
  assert.equal(pages.length, 3);
  assert.equal(pages[2].more, false);
  const ids = pages.flatMap((p) => idsOf(p.state));
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(Object.keys(pages[0].state.vocab).sort(), ['v1', 'v2', 'v3']);
  assert.equal(Object.keys(pages[0].state.word).length, 1);
  assert.equal(Object.keys(pages[1].state.word).length, 2);
  assert.equal(Object.keys(pages[1].state.listen).length, 2);
  assert.equal(Object.keys(pages[2].state.listen).length, 1);
  assert.equal(Object.keys(pages[2].state.dictation).length, 2);
  assert.equal(Object.keys(pages[2].state.exams).length, 1);
});

test('C5: an old-format cursor works as the same mark for every collection', async () => {
  const { write, get } = await setup();
  await write(['a', 'b', 'c'].map(vocab));
  const { cursor } = (await get()).json();
  await write([
    vocab('d'),
    { collection: 'answers', id: 'q1', data: { picked: 'A', correct: true, tries: 1, updatedAt: 'x' } },
  ]);
  const answer = (await get(`?limit=200&since=${cursor}`)).json();
  assert.deepEqual(Object.keys(answer.state.vocab), ['d']);
  assert.deepEqual(Object.keys(answer.state.listen), ['q1']);
  assert.equal(answer.more, false);
  assert.ok(answer.cursor);
});

test('C6: the cursor of a finished walk returns only what is new', async () => {
  const { write, get } = await setup();
  for (const id of ['a', 'b', 'c', 'd', 'e']) await write([vocab(id)]);
  const pages = await walk(get, 2);
  const { cursor } = pages[pages.length - 1];
  await write([{ collection: 'answers', id: 'q1', data: { picked: 'A', correct: true, tries: 1, updatedAt: 'x' } }]);
  const answer = (await get(`?limit=2&since=${cursor}`)).json();
  assert.deepEqual(Object.keys(answer.state.listen), ['q1']);
  assert.deepEqual(answer.state.vocab, {});
  assert.equal(answer.more, false);
});

test('C7: malformed cursors are refused with 400', async () => {
  const { write, get } = await setup();
  await write([vocab('a')]);
  const { cursor } = (await get('?limit=2')).json();
  assert.equal((await get('?since=abc')).statusCode, 400);
  assert.equal((await get('?since=1.2')).statusCode, 400);
  assert.equal((await get(`?limit=2&since=!${cursor}`)).statusCode, 400);
  assert.equal((await get(`?limit=2&since=${cursor.slice(1)}`)).statusCode, 400);
  assert.equal(
    (await get(`?limit=2&since=${Buffer.from('{"nope":"1.000000000"}').toString('base64url')}`)).statusCode,
    400,
  );
  assert.equal((await get('?limit=2&page=abc')).statusCode, 400);
});

test('C8: docs written between two pages are never lost', async () => {
  const { write, get } = await setup();
  for (const id of ['a', 'b', 'c', 'd']) await write([vocab(id)]);
  await write([{ collection: 'answers', id: 'q0', data: { picked: 'A', correct: true, tries: 1, updatedAt: 'x' } }]);
  const first = (await get('?limit=2')).json();
  await write([
    vocab('v-late'),
    { collection: 'answers', id: 'a-late', data: { picked: 'B', correct: false, tries: 1, updatedAt: 'x' } },
  ]);
  const seen = [...Object.keys(first.state.vocab)];
  const rest = [];
  let answer = first;
  while (answer.more) {
    answer = (await get(`?limit=2&page=${answer.page}`)).json();
    rest.push(answer);
  }
  const all = [first, ...rest];
  assert.ok(
    all.flatMap((p) => Object.keys(p.state.listen)).includes('a-late'),
    'answers not yet read arrive in this walk',
  );
  const next = (await get(`?limit=2&since=${answer.cursor}`)).json();
  const lateVocab = [...all.flatMap((p) => Object.keys(p.state.vocab)), ...Object.keys(next.state.vocab)];
  assert.ok(lateVocab.includes('v-late'), 'vocabulary written after it was read arrives in the next pull');
  assert.ok(seen.length === 2);
});

test('C9: a tombstoned saved word appears once, in the same shape as the unpaged answer', async () => {
  const { write, get } = await setup();
  await write(
    ['a', 'b', 'c'].map((id) => ({
      collection: 'words',
      id,
      data: { word: id, deleted: id === 'b', updatedAt: '2026-12-17T01:00:00.000Z' },
    })),
  );
  const unpaged = (await get()).json().state;
  const pages = await walk(get, 2);
  const merged = Object.assign({}, ...pages.map((p) => p.state.word));
  assert.deepEqual(merged, unpaged.word);
  assert.equal(pages.filter((p) => 'b' in p.state.word).length, 1);
});

test('C11: limit 1 and 200 are accepted; 0, -1, abc, 201 and 1.5 are refused', async () => {
  const { get } = await setup();
  for (const ok of ['1', '200']) assert.equal((await get(`?limit=${ok}`)).statusCode, 200);
  for (const bad of ['0', '-1', 'abc', '201', '1.5'])
    assert.equal((await get(`?limit=${bad}`)).statusCode, 400, `limit=${bad}`);
});

test('page needs limit, and cannot come with since', async () => {
  const { write, get } = await setup();
  await write(['a', 'b', 'c'].map(vocab));
  const first = (await get('?limit=1')).json();
  assert.equal((await get(`?page=${first.page}`)).statusCode, 400);
  assert.equal((await get(`?limit=1&page=${first.page}&since=1000.000000000`)).statusCode, 400);
});

test('C12: an unknown query parameter is neither stripped nor refused', async () => {
  const { get } = await setup();
  assert.equal((await get('?foo=1')).statusCode, 200);
});

test('C16: the contract names limit (1-200), page, and the paging answer fields', async () => {
  const yaml = readFileSync(new URL('../openapi.app.yaml', import.meta.url), 'utf8');
  const entry = yaml.slice(yaml.indexOf('/app/v1/progress/changes:'), yaml.indexOf('/app/v1/progress/batch:'));
  assert.match(entry, /name: limit[^\n]*minimum: 1[^\n]*maximum: 200/);
  assert.match(entry, /name: page/);
  assert.match(entry, /more/);
  assert.match(entry, /cursor/);
});
