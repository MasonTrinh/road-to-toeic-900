import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testApp } from './helpers.js';
import { authHeader, fakeFindVoice, fakeGemini, fakeKeyRepository, fakeVerifyIdToken, fakeWordRepository, USER } from './fakes.js';

const KEY = 'rt_' + 'a'.repeat(43);
const keyHeader = { 'x-extension-key': KEY };

function deps() {
  return {
    verifyIdToken: fakeVerifyIdToken,
    keyRepository: fakeKeyRepository(new Map([[USER.uid, KEY]])),
    wordRepository: fakeWordRepository(),
    askGemini: fakeGemini(),
    findVoice: fakeFindVoice,
  };
}

const put = (app, id, body, headers = keyHeader) => app.inject({ method: 'PUT', url: `/public/v1/words/${id}`, headers, payload: body });

test('lookup works without a key and returns the entry shape', async () => {
  const app = await testApp(deps());
  const res = await app.inject({ method: 'POST', url: '/public/v1/words/lookup', payload: { text: 'agenda', sentence: 'The agenda is ready.' } });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(Object.keys(res.json()).sort(), ['example', 'ipa', 'meaningVi', 'pos', 'voice', 'word']);
});

test('lookup: wrong key 401, empty text 400', async () => {
  const app = await testApp(deps());
  const wrong = await app.inject({ method: 'POST', url: '/public/v1/words/lookup', headers: { 'x-extension-key': 'rt_' + 'b'.repeat(43) }, payload: { text: 'agenda' } });
  assert.equal(wrong.statusCode, 401);
  assert.deepEqual(wrong.json(), { error: 'Invalid key.' });
  const empty = await app.inject({ method: 'POST', url: '/public/v1/words/lookup', payload: { text: '123' } });
  assert.equal(empty.statusCode, 400);
});

test('lookup without a key is limited per IP; the 11th call in a minute gets 429', async () => {
  const app = await testApp(deps());
  const codes = [];
  for (let i = 0; i < 11; i += 1) {
    codes.push((await app.inject({ method: 'POST', url: '/public/v1/words/lookup', remoteAddress: '10.9.9.9', payload: { text: 'agenda' } })).statusCode);
  }
  assert.deepEqual(codes.slice(0, 10), Array(10).fill(200));
  assert.equal(codes[10], 429);
});

test('save, check, save again, remove with a key', async () => {
  const d = deps();
  const app = await testApp(d);
  assert.deepEqual((await app.inject({ method: 'GET', url: '/public/v1/words/my-agenda', headers: keyHeader })).json(), { already: false, id: 'my-agenda' });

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
  const entry = { word: 'agenda', pos: 'n', meaningVi: 'chương trình nghị sự', ipa: {}, example: {}, voice: { us: 'javascript:alert(1)' } };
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
  assert.equal((await app.inject({ method: 'GET', url: '/public/v1/words/agenda', headers: keyHeader })).statusCode, 400);
  assert.equal((await put(app, 'my-other', { text: 'agenda' })).statusCode, 400);
  assert.equal((await app.inject({ method: 'DELETE', url: '/public/v1/words/my-never', headers: keyHeader })).statusCode, 404);
});

test('the app group serves the same words to a signed-in user, and refuses a key', async () => {
  const app = await testApp(deps());
  const res = await app.inject({ method: 'PUT', url: '/app/v1/words/my-agenda', headers: authHeader, payload: { text: 'agenda' } });
  assert.equal(res.json().saved, true);
  const check = await app.inject({ method: 'GET', url: '/app/v1/words/my-agenda', headers: authHeader });
  assert.deepEqual(check.json(), { already: true, id: 'my-agenda' });
  assert.equal((await app.inject({ method: 'GET', url: '/app/v1/words/my-agenda', headers: keyHeader })).statusCode, 401);
});
