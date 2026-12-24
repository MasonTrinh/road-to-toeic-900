// Saved help-chat conversations: `chat/{chatId}`, their routes, and what is never stored.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildApp } from '../src/buildApp.js';
import { chatRepository } from '../src/repositories/chatRepository.js';
import { chatDocumentWithExchange } from '../src/rules/chatHistoryRules.js';
import { testApp } from './helpers.js';
import { authHeader, fakeChatAi, fakeChatRepository, fakeDependencies, NOW, USER } from './fakes.js';

const QUESTIONS_URL = '/app/v1/chicken/questions';
const CHATS_URL = '/app/v1/chicken/chats';

const ask = (app, body = {}) =>
  app.inject({
    method: 'POST',
    url: QUESTIONS_URL,
    headers: authHeader,
    payload: { question: 'a?', heat: 1, ...body },
  });
const call = (app, method, url, headers = authHeader) => app.inject({ method, url, headers });

/** A counter that never reaches a limit. */
const noLimit = { countOneMore: async () => 1 };

/** The app over one chat store, with a clock that moves a second at every reading. */
async function appWithStore(overrides = {}) {
  const chatRepositoryFake = fakeChatRepository();
  let second = 0;
  const app = await testApp({
    chatRepository: chatRepositoryFake,
    chatCounter: noLimit,
    now: () => new Date(Date.parse(NOW) + 1000 * (second += 1)).toISOString(),
    ...overrides,
  });
  return { app, documents: chatRepositoryFake.documents };
}

test('the first question starts a conversation; the next one with its chatId is added to it', async () => {
  const { app, documents } = await appWithStore();
  const first = (await ask(app, { question: ' "agenda" là gì? ' })).json();
  assert.equal(typeof first.chatId, 'string');
  const second = (await ask(app, { question: 'còn "budget"?', chatId: first.chatId })).json();
  assert.equal(second.chatId, first.chatId);
  assert.equal(documents.size, 1);
  const stored = documents.get(first.chatId);
  assert.equal(stored.uid, USER.learnerId);
  assert.equal(stored.title, '"agenda" là gì?');
  assert.ok(stored.createdAt < stored.updatedAt);
  assert.deepEqual(
    stored.messages.map((message) => message.question),
    ['"agenda" là gì?', 'còn "budget"?'],
  );
  assert.deepEqual(Object.keys(stored.messages[0]).sort(), ['answer', 'kind', 'opener', 'question']);
  const opened = await call(app, 'GET', `${CHATS_URL}/${first.chatId}`);
  assert.deepEqual(opened.json(), { id: first.chatId, messages: stored.messages });
});

test('two questions at once in one conversation are both kept', async () => {
  const { app, documents } = await appWithStore();
  const { chatId } = (await ask(app)).json();
  await Promise.all([ask(app, { question: 'b?', chatId }), ask(app, { question: 'c?', chatId })]);
  assert.equal(documents.get(chatId).messages.length, 3);
});

test('the list has the 20 latest, newest first, with short titles; only the owner sees them', async () => {
  const { app } = await appWithStore();
  const ids = [];
  for (let i = 0; i < 21; i += 1) ids.push((await ask(app, { question: `câu ${i} ${'x'.repeat(100)}` })).json().chatId);
  await ask(app, { question: 'again', chatId: ids[1] });
  const { chats } = (await call(app, 'GET', CHATS_URL)).json();
  assert.equal(chats.length, 20);
  assert.equal(chats[0].id, ids[1]);
  assert.equal(chats[1].id, ids[20]);
  assert.ok(!chats.some((chat) => chat.id === ids[0]));
  assert.deepEqual(Object.keys(chats[0]).sort(), ['id', 'title', 'updatedAt']);
  assert.equal([...chats[0].title].length, 60);
  assert.ok(chats[0].title.endsWith('…'));
});

test("someone else's conversation is 404 to open and delete, not listed, and never written to", async () => {
  const chatStore = fakeChatRepository();
  const appOf = (learnerId) =>
    testApp({
      chatRepository: chatStore,
      chatCounter: noLimit,
      verifyFirebaseIdToken: async () => ({ learnerId }),
    });
  const owner = await appOf('user-a');
  const stranger = await appOf('user-b');
  // An id that starts like the owner's must not fall into the owner's range.
  const lookalike = await appOf('user-a2');
  const { chatId } = (await ask(owner)).json();
  for (const app of [stranger, lookalike]) {
    assert.equal((await call(app, 'GET', `${CHATS_URL}/${chatId}`)).statusCode, 404);
    assert.equal((await call(app, 'DELETE', `${CHATS_URL}/${chatId}`)).statusCode, 404);
    assert.deepEqual((await call(app, 'GET', CHATS_URL)).json(), { chats: [] });
  }
  const written = (await ask(stranger, { chatId })).json();
  assert.deepEqual([written.chatId, written.kind], [null, 'answer']);
  assert.equal(chatStore.documents.size, 1);
  assert.equal(chatStore.documents.get(chatId).messages.length, 1);
  assert.equal((await call(owner, 'DELETE', `${CHATS_URL}/${chatId}`)).statusCode, 204);
  assert.equal((await call(owner, 'GET', `${CHATS_URL}/${chatId}`)).statusCode, 404);
});

test('a conversation deleted while its answer is on the way stays deleted', async () => {
  let answerNow;
  let aiAsked;
  const asked = new Promise((resolve) => (aiAsked = resolve));
  const held = new Promise((resolve) => (answerNow = resolve));
  let isHeld = false;
  const { app, documents } = await appWithStore({
    askGeminiToAnswerChatQuestion: async () => {
      if (isHeld) {
        aiAsked();
        await held;
      }
      return { kind: 'vocabulary', guideIds: [], answer: 'ok' };
    },
  });
  const { chatId } = (await ask(app)).json();
  isHeld = true;
  const pending = ask(app, { question: 'b?', chatId }).then((response) => response.json());
  await asked;
  assert.equal((await call(app, 'DELETE', `${CHATS_URL}/${chatId}`)).statusCode, 204);
  answerNow();
  const reply = await pending;
  assert.deepEqual([reply.chatId, reply.answer], [null, 'ok']);
  assert.equal(documents.size, 0);
});

test('a guest gets 401 on every history route', async () => {
  const { app } = await appWithStore();
  for (const [method, url] of [
    ['GET', CHATS_URL],
    ['GET', `${CHATS_URL}/abc`],
    ['DELETE', `${CHATS_URL}/abc`],
  ])
    assert.equal((await call(app, method, url, {})).statusCode, 401, `${method} ${url}`);
});

test('a distress exchange is never stored: by phrase, or reported by the AI, new chat or old', async () => {
  const askAi = fakeChatAi();
  const { app, documents } = await appWithStore({ askGeminiToAnswerChatQuestion: askAi });
  assert.equal((await ask(app, { question: 'mình không muốn sống nữa' })).json().chatId, null);
  assert.equal(documents.size, 0);
  const { chatId } = (await ask(app)).json();
  const before = structuredClone(documents.get(chatId));
  assert.equal((await ask(app, { question: 'mình muốn tự tử', chatId })).json().chatId, chatId);
  assert.deepEqual(documents.get(chatId), before);

  const flagged = await appWithStore({
    askGeminiToAnswerChatQuestion: fakeChatAi({ kind: 'distress', guideIds: [], answer: '' }),
  });
  assert.equal((await ask(flagged.app, { question: 'biến mất cho đỡ khổ mọi người' })).json().chatId, null);
  assert.equal(flagged.documents.size, 0);
});

test('a save that fails still answers, keeps the old chatId and logs no text', async () => {
  const lines = [];
  const failure = async () => {
    throw Object.assign(new Error('SECRET-QUESTION in the message'), { code: 14 });
  };
  const app = await buildApp({
    dependencies: fakeDependencies({
      chatRepository: { createChatDocument: failure, updateChatDocument: failure },
    }),
    logger: { stream: { write: (line) => lines.push(line) } },
  });
  const fresh = await ask(app, { question: 'SECRET-QUESTION' });
  assert.deepEqual([fresh.statusCode, fresh.json().chatId, fresh.json().answer], [200, null, 'Một câu trả lời.']);
  assert.equal((await ask(app, { question: 'SECRET-QUESTION', chatId: 'old1' })).json().chatId, 'old1');
  assert.match(lines.join(''), /chat not saved/);
  assert.match(lines.join(''), /"errorCode":14/);
  assert.doesNotMatch(lines.join(''), /SECRET|Một câu trả lời/);
});

test('a save that never answers does not hold the reply back', async () => {
  const lines = [];
  const never = () => new Promise(() => {});
  const app = await buildApp({
    dependencies: fakeDependencies({
      chatRepository: { newChatId: () => 'new1', createChatDocument: never, updateChatDocument: never },
    }),
    logger: { stream: { write: (line) => lines.push(line) } },
  });
  const startedAt = Date.now();
  const [fresh, continued] = await Promise.all([
    ask(app, { question: 'SECRET-QUESTION' }),
    ask(app, { question: 'SECRET-QUESTION', chatId: 'old1' }),
  ]);
  assert.ok(Date.now() - startedAt < 5000);
  assert.deepEqual([fresh.json().chatId, continued.json().chatId], [null, 'old1']);
  assert.match(lines.join(''), /"errorName":"TimeoutError"/);
  assert.doesNotMatch(lines.join(''), /SECRET/);
});

test('a save that lands late does not move the conversation back in time', () => {
  const reply = { kind: 'answer', opener: '', answer: 'a' };
  const current = { title: 't', messages: [], createdAt: '2026-01-01', updatedAt: '2026-01-03' };
  const next = chatDocumentWithExchange(current, { learnerId: 'u', question: 'q', reply, now: '2026-01-02' });
  assert.deepEqual([next.updatedAt, next.uidAndUpdatedAt], ['2026-01-03', 'u|2026-01-03']);
});

test('a long conversation keeps its latest 50 exchanges and its first title', async () => {
  const { app, documents } = await appWithStore({
    askGeminiToAnswerChatQuestion: fakeChatAi({ kind: 'vocabulary', guideIds: [], answer: 'y'.repeat(5000) }),
  });
  const { chatId } = (await ask(app, { question: 'q0' })).json();
  for (let i = 1; i <= 50; i += 1) await ask(app, { question: `q${i}`, chatId });
  const stored = documents.get(chatId);
  assert.equal(stored.messages.length, 50);
  assert.equal(stored.messages[0].question, 'q1');
  assert.equal(stored.title, 'q0');
  assert.equal(stored.messages[0].answer.length, 2000);
});

test('chatId may be null; a malformed one is 400', async () => {
  const { app } = await appWithStore();
  assert.equal((await ask(app, { chatId: null })).statusCode, 200);
  assert.equal((await ask(app, { chatId: 'a/b' })).statusCode, 400);
});

test('the browser rules never open the chat collection', () => {
  const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8');
  assert.doesNotMatch(rules, /match \/chat\b|'chat'/);
});

/** A Firestore stand-in that records what the repository asks of it. */
function recordingFirestore(stored) {
  const calls = [];
  const snapshot = { id: 'c1', exists: Boolean(stored), data: () => stored };
  const reference = (id) => ({
    id,
    get: async () => (calls.push(['get', id]), snapshot),
    delete: async () => calls.push(['delete', id]),
  });
  const query = {};
  for (const step of ['where', 'orderBy', 'limit', 'select'])
    query[step] = (...stepArguments) => (calls.push([step, ...stepArguments]), query);
  query.get = async () => ({ docs: [snapshot] });
  const database = {
    collection: (name) => (calls.push(['collection', name]), { doc: (id = 'new1') => reference(id), ...query }),
    runTransaction: async (run, options) => (
      calls.push(['transaction', options]),
      run({
        get: async (documentReference) => (calls.push(['transaction.get', documentReference.id]), snapshot),
        set: (documentReference, data) => calls.push(['transaction.set', documentReference.id, data]),
        create: (documentReference, data) => calls.push(['create', documentReference.id, data]),
      })
    ),
  };
  return { calls, repository: chatRepository(() => database) };
}

test('repository: an update reads and writes in one transaction; the builder may refuse', async () => {
  const { calls, repository } = recordingFirestore({ n: 1 });
  assert.equal(await repository.updateChatDocument('c1', (current) => ({ n: current.n + 1 })), true);
  assert.deepEqual(calls.slice(1), [
    ['transaction', { maxAttempts: 2 }],
    ['transaction.get', 'c1'],
    ['transaction.set', 'c1', { n: 2 }],
  ]);
  assert.equal(await repository.updateChatDocument('c1', () => null), false);
  assert.equal(calls.filter(([step]) => step === 'transaction.set').length, 1);
});

test('repository: the list is one field, ranged, sorted and limited as asked (no composite index)', async () => {
  const { calls, repository } = recordingFirestore({ title: 't' });
  const found = await repository.listChatDocumentsInRange({
    field: 'k',
    from: 'a',
    below: 'b',
    limit: 20,
    fields: ['title'],
  });
  assert.deepEqual(found, [{ id: 'c1', title: 't' }]);
  assert.deepEqual(calls, [
    ['collection', 'chat'],
    ['where', 'k', '>=', 'a'],
    ['where', 'k', '<', 'b'],
    ['orderBy', 'k', 'desc'],
    ['limit', 20],
    ['select', 'title'],
  ]);
});
