import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { MAX_SENTENCE } from '../../packages/shared/words.js';
import { authHeader, fakeDeps, fakeKeyRepository, NOW, USER } from './fakes.js';

const KEY = 'rt_' + 'a'.repeat(43);
const keyHeader = { 'x-extension-key': KEY };

const deps = () => fakeDeps({ keyRepository: fakeKeyRepository(new Map([[USER.uid, KEY]])) });

const put = (app, id, body, headers = keyHeader) =>
  app.inject({ method: 'PUT', url: `/public/v1/words/${id}`, headers, payload: body });

test('lookup works without a key and returns the entry shape', async () => {
  const app = await testApp(deps());
  const res = await app.inject({
    method: 'POST',
    url: '/public/v1/words/lookup',
    payload: { text: 'agenda', sentence: 'The agenda is ready.' },
  });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(Object.keys(res.json()).sort(), ['example', 'ipa', 'meaningVi', 'pos', 'voice', 'word']);
});

test('lookup: wrong key 401, empty text 400', async () => {
  const app = await testApp(deps());
  const wrong = await app.inject({
    method: 'POST',
    url: '/public/v1/words/lookup',
    headers: { 'x-extension-key': 'rt_' + 'b'.repeat(43) },
    payload: { text: 'agenda' },
  });
  assert.equal(wrong.statusCode, 401);
  assert.deepEqual(wrong.json(), { error: 'Invalid key.' });
  const empty = await app.inject({ method: 'POST', url: '/public/v1/words/lookup', payload: { text: '123' } });
  assert.equal(empty.statusCode, 400);
});

test('lookup without a key is limited per IP; the 11th call in a minute gets 429', async () => {
  const app = await testApp(deps());
  const codes = [];
  for (let i = 0; i < 11; i += 1) {
    codes.push(
      (
        await app.inject({
          method: 'POST',
          url: '/public/v1/words/lookup',
          remoteAddress: '10.9.9.9',
          payload: { text: 'agenda' },
        })
      ).statusCode,
    );
  }
  assert.deepEqual(codes.slice(0, 10), Array(10).fill(200));
  assert.equal(codes[10], 429);
});

test('save, check, save again, remove with a key', async () => {
  const d = deps();
  const app = await testApp(d);
  assert.deepEqual(
    (await app.inject({ method: 'GET', url: '/public/v1/words/my-agenda', headers: keyHeader })).json(),
    { already: false, id: 'my-agenda' },
  );

  const saved = await put(app, 'my-agenda', { text: 'agenda', sentence: 'The agenda is ready.' });
  assert.equal(saved.statusCode, 200);
  assert.equal(saved.json().saved, true);
  assert.equal(d.wordRepository.docs.get(`${USER.uid}/my-agenda`).context, 'The agenda is ready.');

  const again = await put(app, 'my-agenda', { text: 'agenda' });
  assert.deepEqual(again.json(), { saved: false, already: true, id: 'my-agenda' });
  assert.equal(d.askGemini.calls, 1, 'a repeat save costs no Gemini call');

  const removed = await app.inject({ method: 'DELETE', url: '/public/v1/words/my-agenda', headers: keyHeader });
  assert.deepEqual(removed.json(), { removed: true, id: 'my-agenda' });
  assert.equal(d.wordRepository.docs.get(`${USER.uid}/my-agenda`).deleted, true);
});

test('save with an entry already looked up makes no Gemini call', async () => {
  const d = deps();
  const app = await testApp(d);
  const entry = {
    word: 'agenda',
    pos: 'n',
    meaningVi: 'chương trình nghị sự',
    ipa: {},
    example: {},
    voice: { us: 'javascript:alert(1)' },
  };
  const res = await put(app, 'my-agenda', { text: 'agenda', entry });
  assert.equal(res.json().saved, true);
  assert.equal(d.askGemini.calls, 0);
  assert.deepEqual(res.json().word.voice, {}, 'non-https voice links are dropped');
});

test('a word saved under its base form is not overwritten', async () => {
  const d = deps();
  const app = await testApp(d);
  await put(app, 'my-reluctant', { text: 'reluctant' });
  const res = await put(app, 'my-reluctantly', { text: 'reluctantly' });
  assert.deepEqual(res.json(), { saved: false, already: true, id: 'my-reluctant' });
});

test('save, check and remove refuse callers without a key; bad id and mismatched text are 400', async () => {
  const app = await testApp(deps());
  assert.equal((await put(app, 'my-agenda', { text: 'agenda' }, {})).statusCode, 401);
  assert.equal((await app.inject({ method: 'GET', url: '/public/v1/words/my-agenda' })).statusCode, 401);
  assert.equal(
    (await app.inject({ method: 'GET', url: '/public/v1/words/agenda', headers: keyHeader })).statusCode,
    400,
  );
  assert.equal((await put(app, 'my-other', { text: 'agenda' })).statusCode, 400);
  assert.equal(
    (await app.inject({ method: 'DELETE', url: '/public/v1/words/my-never', headers: keyHeader })).statusCode,
    404,
  );
});

test('the app group serves the same words to a signed-in user, and refuses a key', async () => {
  const app = await testApp(deps());
  const res = await app.inject({
    method: 'PUT',
    url: '/app/v1/words/my-agenda',
    headers: authHeader,
    payload: { text: 'agenda' },
  });
  assert.equal(res.json().saved, true);
  const check = await app.inject({ method: 'GET', url: '/app/v1/words/my-agenda', headers: authHeader });
  assert.deepEqual(check.json(), { already: true, id: 'my-agenda' });
  assert.equal(
    (await app.inject({ method: 'GET', url: '/app/v1/words/my-agenda', headers: keyHeader })).statusCode,
    401,
  );
});

// --- gaps found by the refactor survey (2026-12-19) ---

test('a malformed key is refused like an unknown one', async () => {
  const app = await testApp(deps());
  const res = await app.inject({
    method: 'POST',
    url: '/public/v1/words/lookup',
    headers: { 'x-extension-key': 'not-a-key' },
    payload: { text: 'agenda' },
  });
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.json(), { error: 'Invalid key.' });
});

test('save refuses, in this order: nothing to look up, an id that does not match, an entry that is not a word', async () => {
  const d = deps();
  const app = await testApp(d);
  const errorOf = async (id, body) => (await put(app, id, body)).json().error;
  assert.equal(await errorOf('my-agenda', { text: '123' }), 'Nothing to look up.');
  assert.equal(await errorOf('my-other', { text: 'agenda', entry: {} }), 'The id does not match the text.');
  assert.equal(await errorOf('my-agenda', { text: 'agenda', entry: {} }), 'The entry is not a usable word.');
  assert.equal(d.wordRepository.docs.size, 0);
  assert.equal(d.askGemini.calls, 0);
});

test('the sentence is cut to MAX_SENTENCE, and the word itself is used when none is sent', async () => {
  const d = deps();
  const app = await testApp(d);
  await put(app, 'my-agenda', { text: 'agenda', sentence: 'x'.repeat(2000) });
  await put(app, 'my-budget', { text: 'budget' });
  assert.equal(d.wordRepository.docs.get(`${USER.uid}/my-agenda`).context.length, MAX_SENTENCE);
  assert.equal(d.wordRepository.docs.get(`${USER.uid}/my-budget`).context, 'budget');
});

test('the app group looks a word up and removes it; saved and removed words carry the server time', async () => {
  let time = NOW;
  const d = { ...deps(), now: () => time };
  const app = await testApp(d);
  const lookup = await app.inject({
    method: 'POST',
    url: '/app/v1/words/lookup',
    headers: authHeader,
    payload: { text: 'agenda' },
  });
  assert.equal(lookup.json().word, 'agenda');
  assert.equal(
    (await app.inject({ method: 'POST', url: '/app/v1/words/lookup', headers: authHeader, payload: { text: '123' } }))
      .statusCode,
    400,
  );

  await app.inject({ method: 'PUT', url: '/app/v1/words/my-agenda', headers: authHeader, payload: { text: 'agenda' } });
  const saved = d.wordRepository.docs.get(`${USER.uid}/my-agenda`);
  assert.deepEqual([saved.createdAt, saved.updatedAt], [NOW, NOW]);

  time = '2026-12-20T09:00:00.000Z';
  const removed = await app.inject({ method: 'DELETE', url: '/app/v1/words/my-agenda', headers: authHeader });
  assert.deepEqual(removed.json(), { removed: true, id: 'my-agenda' });
  const tombstone = d.wordRepository.docs.get(`${USER.uid}/my-agenda`);
  assert.deepEqual([tombstone.deleted, tombstone.updatedAt], [true, time]);
  assert.equal(
    (await app.inject({ method: 'DELETE', url: '/app/v1/words/my-never', headers: authHeader })).statusCode,
    404,
  );
});
