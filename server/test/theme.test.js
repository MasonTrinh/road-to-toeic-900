import { test } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../src/config.js';
import { themeRepository } from '../src/repositories/theme.repository.js';
import { testApp } from './helpers.js';

// A one-document Firestore stand-in that counts reads, and a shared cache that records the lifetime it was given.
function fakeDb(stored = null) {
  const db = { reads: 0, writes: [], stored };
  db.of = () => ({
    doc: () => ({
      get: async () => { db.reads += 1; return { exists: db.stored !== null, data: () => db.stored }; },
      set: async (value) => { db.writes.push(value); db.stored = value; },
    }),
  });
  return db;
}
function fakeCache(store = new Map()) {
  return {
    store,
    ttls: [],
    async get(key) { return store.has(key) ? store.get(key) : null; },
    async set(key, value, ttl) { store.set(key, value); this.ttls.push(ttl); },
  };
}
const app = (repo) => testApp({ themeRepository: repo });

test('nobody has chosen yet: the default event, read from Firestore and not cached', async () => {
  const db = fakeDb();
  const cache = fakeCache();
  const res = await (await app(themeRepository(db.of, { cache }))).inject({ method: 'GET', url: '/app/v1/theme' });
  assert.deepEqual(res.json(), { event: 'ha-giang' });
  assert.equal(cache.store.size, 0, 'a missing document is not cached, so a first choice shows at once');
});

test('the theme is read from Firestore once, then from the shared cache', async () => {
  const db = fakeDb({ event: 'mid-autumn', updatedAt: 'x' });
  const cache = fakeCache();
  const first = await app(themeRepository(db.of, { cache }));
  assert.deepEqual((await first.inject({ method: 'GET', url: '/app/v1/theme' })).json(), { event: 'mid-autumn' });
  const second = await app(themeRepository(db.of, { cache })); // another server instance
  assert.deepEqual((await second.inject({ method: 'GET', url: '/app/v1/theme' })).json(), { event: 'mid-autumn' });
  assert.equal(db.reads, 1);
  assert.deepEqual(cache.ttls, [3600], 'the cached theme has a short safety lifetime');
});

test('"None" chosen on purpose is kept, not replaced by the default', async () => {
  const res = await (await app(themeRepository(fakeDb({ event: null }).of))).inject({ method: 'GET', url: '/app/v1/theme' });
  assert.deepEqual(res.json(), { event: null });
});

test('an event the code no longer knows reads as the default', async () => {
  const res = await (await app(themeRepository(fakeDb({ event: 'removed-event' }).of))).inject({ method: 'GET', url: '/app/v1/theme' });
  assert.deepEqual(res.json(), { event: 'ha-giang' });
});

test('GET /app/v1/theme carries an ETag, so a repeat read is a 304', async () => {
  const server = await app(themeRepository(fakeDb({ event: 'women-day' }).of));
  const first = await server.inject({ method: 'GET', url: '/app/v1/theme' });
  const again = await server.inject({ method: 'GET', url: '/app/v1/theme', headers: { 'if-none-match': first.headers.etag } });
  assert.equal(again.statusCode, 304);
});

// --- changing it ---

async function change({ key = 'secret', adminKey = 'secret', event = 'women-day' } = {}) {
  config.adminKey = adminKey;
  const db = fakeDb({ event: 'ha-giang' });
  const cache = fakeCache(new Map([['theme', { event: 'ha-giang' }]]));
  const server = await app(themeRepository(db.of, { cache }));
  const headers = key === null ? {} : { 'x-admin-key': key };
  const res = await server.inject({ method: 'PUT', url: '/app/v1/theme', headers, payload: { event } });
  return { res, db, cache, server };
}

test('the owner changes the theme: Firestore is written and the cached value is replaced, so the next read is new', async () => {
  const { res, db, cache, server } = await change();
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { event: 'women-day' });
  assert.equal(db.writes[0].event, 'women-day');
  assert.deepEqual(cache.store.get('theme'), { event: 'women-day' });
  assert.deepEqual((await server.inject({ method: 'GET', url: '/app/v1/theme' })).json(), { event: 'women-day' });
});

test('"None" can be chosen (event: null)', async () => {
  const { res, db } = await change({ event: null });
  assert.equal(res.statusCode, 200);
  assert.equal(db.writes[0].event, null);
});

test('a wrong or missing admin key cannot change the theme', async () => {
  for (const key of ['wrong', 'secre', '', null]) {
    const { res, db } = await change({ key });
    assert.equal(res.statusCode, 401, String(key));
    assert.equal(db.writes.length, 0);
  }
});

test('with no ADMIN_API_KEY configured the route is closed, even for an empty key', async () => {
  for (const key of ['', 'anything', null]) {
    const { res, db } = await change({ adminKey: '', key });
    assert.equal(res.statusCode, 403, String(key));
    assert.equal(db.writes.length, 0);
  }
});

test('an unknown event or extra field is refused with 400', async () => {
  assert.equal((await change({ event: 'christmas' })).res.statusCode, 400);
  config.adminKey = 'secret';
  const server = await app(themeRepository(fakeDb().of));
  const res = await server.inject({ method: 'PUT', url: '/app/v1/theme', headers: { 'x-admin-key': 'secret' }, payload: { event: 'ha-giang', extra: 1 } });
  assert.equal(res.statusCode, 400);
});
