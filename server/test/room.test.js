import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOM_PLAYERS_MAX, cleanNameOf, scoreOf } from '../../packages/shared/shareRoom.js';
import {
  ROOM_CACHE_TTL_SECONDS,
  ROOM_WRITES_PER_CALLER_DAY,
  ROOM_WRITES_PER_CALLER_MINUTE,
  ROOM_WRITES_PER_DAY,
} from '../src/rules/roomRules.js';
import { roomRepository } from '../src/repositories/roomRepository.js';
import { testApp } from './helpers.js';
import { NOW, USER, authHeader, fakeChatCounter, fakeRoomRepository, fakeSharedCache } from './fakes.js';

const OWNER_KEY = '11111111-1111-4111-8111-111111111111';
const FRIEND_KEY = '22222222-2222-4222-8222-222222222222';
const QUESTION = { kind: 'question', place: 'day-4/exercises/p11', questionId: 'q1', part: 5 };
const SET = { kind: 'set', place: null, questionIds: ['ets-1-q101', 'ets-1-q102'], count: 2, part: 5 };
const EXAM = {
  kind: 'exam',
  form: '2023-test-3',
  part: null,
  sections: [
    { label: 'Listening', count: 100 },
    { label: 'Reading', count: 100 },
  ],
};

/** An app with its own room store and counter, and the three room calls. */
async function roomApp({ roomRepository: repository = fakeRoomRepository(), limitCounter = fakeChatCounter() } = {}) {
  const app = await testApp({ roomRepository: repository, limitCounter });
  const post = (url, payload, headers = {}) => app.inject({ method: 'POST', url, payload, headers });
  const create = (content = QUESTION, result = { picked: 'B' }, headers) =>
    post('/app/v1/rooms', { content, result, guestKey: OWNER_KEY }, headers);
  const join = (roomId, body = {}, headers) =>
    post(`/app/v1/rooms/${roomId}/players`, { result: { picked: null }, guestKey: FRIEND_KEY, ...body }, headers);
  const read = (roomId, headers = {}) => app.inject({ url: `/app/v1/rooms/${roomId}`, headers });
  return { app, post, create, join, read, repository, limitCounter };
}

test('a guest creates a room and is its owner', async () => {
  const { create, read } = await roomApp();
  const created = await create();
  assert.equal(created.statusCode, 201);
  const { room, playerId } = created.json();
  assert.match(playerId, /^[0-9a-f]{16}$/);
  assert.deepEqual(room, {
    id: 'room1',
    createdAt: NOW,
    content: QUESTION,
    players: [{ id: playerId, name: 'Room owner', isOwner: true, result: { picked: 'B' }, playedAt: NOW }],
  });
  const found = await read(room.id);
  assert.equal(found.statusCode, 200);
  assert.equal(found.headers['cache-control'], 'no-store');
  assert.deepEqual(found.json(), { room });
});

test('a set and an exam make a room too; a missing part is stored as null', async () => {
  const { create } = await roomApp();
  assert.equal((await create(SET, { results: '10' })).statusCode, 201);
  assert.equal((await create(EXAM, { scores: [90, 80] })).statusCode, 201);
  const { part, ...withoutPart } = QUESTION;
  assert.equal((await create(withoutPart)).json().room.content.part, null);
});

test('a friend joins by a cleaned name; a signed-in friend joins with the account name', async () => {
  const { create, join } = await roomApp();
  const { room } = (await create()).json();
  const byName = await join(room.id, { name: '  Minh  <b>! ' });
  assert.equal(byName.statusCode, 200);
  assert.deepEqual(
    byName.json().room.players.map((player) => [player.name, player.isOwner]),
    [
      ['Room owner', true],
      ['Minh b', false],
    ],
  );
  const signedIn = await join(room.id, { name: 'Ignored' }, authHeader);
  const { playerId, room: after } = signedIn.json();
  assert.equal(after.players.find((player) => player.id === playerId).name, USER.name);
  assert.equal(after.players.length, 3);
});

test('a signed-in creator is named after the account', async () => {
  const { create } = await roomApp();
  assert.equal((await create(QUESTION, { picked: null }, authHeader)).json().room.players[0].name, USER.name);
});

test('a second send keeps the first result, writes nothing and counts nothing', async () => {
  const { create, join, repository, limitCounter } = await roomApp();
  const { room, playerId: ownerId } = (await create()).json();
  const first = (await join(room.id, { name: 'Minh' })).json();
  const stored = structuredClone([...repository.documents]);
  const counted = structuredClone([...limitCounter.counts]);
  const again = await join(room.id, { name: 'Other', result: { picked: 'C' } });
  assert.equal(again.statusCode, 200);
  assert.deepEqual(again.json(), first);
  const asOwner = await join(room.id, { guestKey: OWNER_KEY });
  assert.equal(asOwner.json().playerId, ownerId);
  assert.deepEqual([...repository.documents], stored);
  assert.deepEqual([...limitCounter.counts], counted);
});

test('a room holds 50 players, then 409 room_full without counting a write', async () => {
  const { create, join, limitCounter } = await roomApp({ limitCounter: { countOneMore: async () => 1 } });
  const { room } = (await create()).json();
  const keyOf = (number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
  for (let number = 2; number <= ROOM_PLAYERS_MAX; number += 1)
    assert.equal((await join(room.id, { guestKey: keyOf(number), name: 'P' })).statusCode, 200);
  limitCounter.countOneMore = () => assert.fail('a full room must not count');
  const refused = await join(room.id, { guestKey: keyOf(99), name: 'Late' });
  assert.equal(refused.statusCode, 409);
  assert.equal(refused.json().code, 'room_full');
});

test('the transaction refuses a player who arrives after the last place was taken', async () => {
  const repository = fakeRoomRepository();
  const { create, join } = await roomApp({ roomRepository: repository });
  const { room } = (await create()).json();
  const update = repository.updateRoomDocument;
  repository.updateRoomDocument = (roomId, buildNextDocument) => {
    const document = repository.documents.get(roomId);
    for (let number = 1; number < ROOM_PLAYERS_MAX; number += 1) document.players[`p${number}`] = {};
    return update(roomId, buildNextDocument);
  };
  assert.equal((await join(room.id, { name: 'Late' })).statusCode, 409);
});

test('a guest needs a name that survives cleaning', async () => {
  const { create, join } = await roomApp();
  const { room } = (await create()).json();
  for (const body of [{}, { name: '' }, { name: ' <!> ' }]) assert.equal((await join(room.id, body)).statusCode, 400);
});

test('content and result that do not fit are 400 and count nothing', async () => {
  const { create, join, limitCounter } = await roomApp();
  const unfit = [
    [QUESTION, { results: '1' }],
    [SET, { results: '101' }],
    [SET, { picked: null }],
    [EXAM, { scores: [1] }],
    [EXAM, { scores: [101, 0] }],
    [{ ...QUESTION, place: null }, { picked: null }],
    [{ ...SET, count: 3 }, { results: '101' }],
    [{ ...SET, place: 'day-4/exercises/p11' }, { results: '10' }],
    [{ ...QUESTION, place: '../x' }, { picked: null }],
    [QUESTION, { picked: 'E' }],
    [QUESTION, { picked: null, answer: 'A' }],
    [{ ...QUESTION, answer: 'A' }, { picked: null }],
  ];
  for (const [content, result] of unfit)
    assert.equal((await create(content, result)).statusCode, 400, JSON.stringify([content, result]));
  assert.equal(limitCounter.counts.size, 0);
  for (const [content, result, wrong] of [
    [QUESTION, { picked: 'A' }, { results: '1' }],
    [SET, { results: '10' }, { results: '1' }],
    [EXAM, { scores: [1, 2] }, { scores: [1, 101] }],
  ]) {
    const { room } = (await create(content, result)).json();
    assert.equal((await join(room.id, { name: 'Minh', result: wrong })).statusCode, 400, content.kind);
  }
});

test('a missing room is 404; a malformed id is 400', async () => {
  const { join, read, limitCounter } = await roomApp();
  assert.equal((await read('nothing')).statusCode, 404);
  assert.equal((await join('nothing', { name: 'Minh' })).statusCode, 404);
  assert.equal((await read('__x__')).statusCode, 400);
  assert.equal((await join('a.b', { name: 'Minh' })).statusCode, 400);
  assert.equal(limitCounter.counts.size, 0);
});

test('a token that is sent but invalid is 401 on every room route', async () => {
  const { create, join, read } = await roomApp();
  const bad = { authorization: 'Bearer nope' };
  assert.equal((await create(QUESTION, { picked: null }, bad)).statusCode, 401);
  assert.equal((await join('room1', { name: 'Minh' }, bad)).statusCode, 401);
  assert.equal((await read('room1', bad)).statusCode, 401);
});

test('429: one caller over a minute, and the site over a day', async () => {
  const limitCounter = fakeChatCounter();
  const { create } = await roomApp({ limitCounter });
  for (let number = 0; number < ROOM_WRITES_PER_CALLER_MINUTE; number += 1)
    assert.equal((await create()).statusCode, 201);
  const overMinute = await create();
  assert.equal(overMinute.statusCode, 429);
  assert.equal(overMinute.json().code, 'room_caller_minute_limit');

  limitCounter.counts.clear();
  limitCounter.counts.set(`room:day:${NOW.slice(0, 10)}`, ROOM_WRITES_PER_DAY);
  const overDay = await create();
  assert.equal(overDay.statusCode, 429);
  assert.equal(overDay.json().code, 'room_site_day_limit');
  assert.match(overDay.json().error, /tomorrow/);
  assert.match(overMinute.json().error, /in a minute/);
});

test("429: one caller over a day, without using the site's day", async () => {
  const limitCounter = fakeChatCounter();
  const { create } = await roomApp({ limitCounter });
  const callerDay = `room:caller-day:127.0.0.1:${NOW.slice(0, 10)}`;
  limitCounter.counts.set(callerDay, ROOM_WRITES_PER_CALLER_DAY - 1);
  assert.equal((await create()).statusCode, 201);
  const over = await create();
  assert.equal(over.statusCode, 429);
  assert.equal(over.json().code, 'room_caller_day_limit');
  assert.match(over.json().error, /tomorrow/);
  assert.equal(limitCounter.counts.get(`room:day:${NOW.slice(0, 10)}`), 1);
});

test('503 and nothing written when the writes cannot be counted', async () => {
  const limitCounter = { countOneMore: async () => Promise.reject(new Error('redis down')) };
  const { create, repository } = await roomApp({ limitCounter });
  assert.equal((await create()).statusCode, 503);
  assert.equal(repository.documents.size, 0);
});

test('no answer carries a learnerId, an email or a guestKey', async () => {
  const { create, join, read } = await roomApp();
  const created = await create(QUESTION, { picked: null }, authHeader);
  const { room } = created.json();
  const answers = [created, await join(room.id, { name: 'Minh' }), await read(room.id)];
  for (const answer of answers)
    for (const secret of [USER.learnerId, USER.email, OWNER_KEY, FRIEND_KEY])
      assert.ok(!answer.body.includes(secret), secret);
});

test('shared rules: a cleaned name and the score of each kind', () => {
  assert.equal(cleanNameOf('  A   very-long name that goes on and on '), 'A verylong name that goe');
  assert.deepEqual(scoreOf(QUESTION, { picked: null }), { correct: 1, count: 1 });
  assert.deepEqual(scoreOf(QUESTION, { picked: 'B' }), { correct: 0, count: 1 });
  assert.deepEqual(scoreOf(SET, { results: '10' }), { correct: 1, count: 2 });
  assert.deepEqual(scoreOf(EXAM, { scores: [90, 80] }), { correct: 170, count: 200 });
});

/** A Firestore stand-in holding one room per path; counts reads. A transaction reads it too. */
function storedRooms(documents = new Map()) {
  const calls = { reads: 0, writes: [] };
  const reference = (path) => ({
    id: path.split('/')[1],
    path,
    get: async () => {
      calls.reads += 1;
      return { exists: documents.has(path), data: () => structuredClone(documents.get(path)) };
    },
    create: async (data) => {
      calls.writes.push(['create', path]);
      documents.set(path, structuredClone(data));
    },
  });
  const database = {
    collection: (name) => ({ doc: (id = 'auto1') => reference(`${name}/${id}`) }),
    runTransaction: async (run) =>
      run({
        get: (documentReference) => documentReference.get(),
        set: (documentReference, data) => {
          calls.writes.push(['set', documentReference.path]);
          documents.set(documentReference.path, structuredClone(data));
        },
      }),
  };
  return { calls, documents, database: () => database };
}

test('repository: create under a Firestore id; an update reads and writes in one transaction', async () => {
  const { calls, database } = storedRooms();
  const repository = roomRepository(database);
  const created = await repository.createRoomDocument((roomId) => ({ roomId }));
  assert.deepEqual(created, { roomId: 'auto1', document: { roomId: 'auto1' } });
  assert.deepEqual(await repository.readRoomDocument('auto1'), { roomId: 'auto1' });
  assert.deepEqual(await repository.updateRoomDocument('auto1', () => ({ count: 2 })), { count: 2 });
  assert.deepEqual(await repository.updateRoomDocument('auto1', () => null), { count: 2 });
  assert.deepEqual(calls.writes, [
    ['create', 'rooms/auto1'],
    ['set', 'rooms/auto1'],
  ]);
});

test('repository: a room is read from the shared cache; create and update replace the cached value', async () => {
  const { calls, documents, database } = storedRooms();
  const cache = fakeSharedCache();
  const repository = roomRepository(database, { cache });
  await repository.createRoomDocument(() => ({ count: 1 }));
  assert.deepEqual(await repository.readRoomDocument('auto1'), { count: 1 });
  assert.equal(calls.reads, 0);

  await repository.updateRoomDocument('auto1', (current) => ({ count: current.count + 1 }));
  assert.equal(calls.reads, 1, 'the transaction reads Firestore, not the cache');
  assert.deepEqual(await repository.readRoomDocument('auto1'), { count: 2 });
  assert.equal(calls.reads, 1);
  assert.deepEqual(cache.ttls, [ROOM_CACHE_TTL_SECONDS, ROOM_CACHE_TTL_SECONDS]);

  cache.store.clear();
  assert.deepEqual(await repository.readRoomDocument('auto1'), { count: 2 });
  assert.deepEqual([...cache.store.values()], [documents.get('rooms/auto1')]);
});

test('repository: a missing room is not cached', async () => {
  const { calls, database } = storedRooms();
  const cache = fakeSharedCache();
  const repository = roomRepository(database, { cache });
  assert.equal(await repository.readRoomDocument('nothing'), null);
  assert.equal(await repository.readRoomDocument('nothing'), null);
  assert.equal(await repository.updateRoomDocument('nothing', () => null), null);
  assert.equal(calls.reads, 3);
  assert.equal(cache.store.size, 0);
});
