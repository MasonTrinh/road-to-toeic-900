// Help chat of the angry chicken: POST /app/v1/chicken/questions (ACC lines of phase 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/buildApp.js';
import { config } from '../src/config.js';
import { askGeminiToAnswerChatQuestion } from '../src/integrations/gemini.js';
import { createRedisCounter } from '../src/integrations/redis.js';
import {
  CHAT_LINES,
  GENTLE_LINES,
  GENTLE_UNKNOWN_LINE,
  HEAT,
  KIND_MESSAGE,
} from '../../packages/shared/angryChicken/lines.js';
import { testApp } from './helpers.js';
import { authHeader, fakeChatAi, fakeChatCounter, fakeDependencies } from './fakes.js';

const URL_PATH = '/app/v1/chicken/questions';
const ask = (app, body = {}, headers = authHeader) =>
  app.inject({
    method: 'POST',
    url: URL_PATH,
    headers,
    payload: { question: 'Pause được không?', heat: HEAT.SNAPPY, ...body },
  });

const replyFor = async (aiAnswer, body) => {
  const full = { factIds: [], nearestGuideIds: [], ...aiAnswer };
  const app = await testApp({ askGeminiToAnswerChatQuestion: fakeChatAi(full) });
  // The conversation id is chatHistory.test.js's subject, the suggestions chickenDeadEnd.test.js's.
  const { chatId, suggestions, ...reply } = (await ask(app, body)).json();
  return reply;
};

test('a site answer with a real guide entry gets an opener of the asked heat', async () => {
  const reply = await replyFor({ kind: 'site', guideIds: ['exam-room'], answer: 'Không. Đồng hồ cứ chạy.' });
  assert.equal(reply.kind, 'answer');
  assert.equal(reply.answer, 'Không. Đồng hồ cứ chạy.');
  assert.equal(reply.isGentle, false);
  assert.ok(CHAT_LINES.opener[HEAT.SNAPPY].includes(reply.opener));
});

test('a language answer needs no guide entry; a gentle chat has no opener', async () => {
  const aiAnswer = { kind: 'language', guideIds: [], answer: '"agenda" là chương trình họp.' };
  assert.equal((await replyFor(aiAnswer)).kind, 'answer');
  const gentle = await replyFor(aiAnswer, { isGentle: true });
  assert.deepEqual([gentle.opener, gentle.isGentle], ['', true]);
});

test('ACC: a site answer with no valid guide entry becomes the unknown line', async () => {
  for (const guideIds of [[], ['made-up-page']]) {
    const reply = await replyFor({ kind: 'site', guideIds, answer: 'Phí là 10 đô.' });
    assert.deepEqual(reply, {
      kind: 'unknown',
      opener: '',
      answer: CHAT_LINES.unknown[HEAT.SNAPPY][0],
      isGentle: false,
    });
  }
});

test('unknown and an empty answer are unknown; refusal gets the refusal line; gentle replaces both', async () => {
  assert.equal((await replyFor({ kind: 'unknown', guideIds: [], answer: 'Trời đẹp.' })).kind, 'unknown');
  assert.equal((await replyFor({ kind: 'language', guideIds: [], answer: ' ' })).kind, 'unknown');
  const refusal = await replyFor({ kind: 'refusal', guideIds: [], answer: 'đm' }, { heat: HEAT.SWEARING });
  assert.deepEqual(refusal, {
    kind: 'refusal',
    opener: '',
    answer: CHAT_LINES.refusal[HEAT.SWEARING][0],
    isGentle: false,
  });
  for (const kind of ['unknown', 'refusal'])
    assert.equal((await replyFor({ kind, guideIds: [], answer: '' }, { isGentle: true })).answer, GENTLE_LINES[kind]);
});

test('ACC: a banned word in the answer becomes the unknown line', async () => {
  const reply = await replyFor({ kind: 'language', guideIds: [], answer: 'Đồ mù, mẹ mày.' });
  assert.deepEqual([reply.kind, reply.answer], ['unknown', CHAT_LINES.unknown[HEAT.SNAPPY][0]]);
  const decomposed = await replyFor({ kind: 'language', guideIds: [], answer: 'Mẹ mày.'.normalize('NFD') });
  assert.equal(decomposed.kind, 'unknown');
});

const language = (answer) => replyFor({ kind: 'language', guideIds: [], answer });

test('ordinary dictionary words that are on the banned list can be explained', async () => {
  for (const answer of [
    '"disability" nghĩa là khuyết tật.',
    '"religion" nghĩa là tôn giáo.',
    '"mother-in-law" là mẹ chồng hoặc mẹ vợ.',
    '"autism" là chứng tự kỷ; "nervous system" là hệ thần kinh.',
    '"kill" nghĩa là giết.',
    '"break down" là hỏng.',
  ])
    assert.equal((await language(answer)).kind, 'answer', answer);
});

test('the same words as an insult, or in a site answer, are still blocked; so are capitals and no accents', async () => {
  for (const answer of ['Đồ khuyết tật.', 'thằng thần kinh', 'MẸ MÀY', 'du ma', 'me may', 'Đồ down.'])
    assert.equal((await language(answer)).kind, 'unknown', answer);
  const site = await replyFor({ kind: 'site', guideIds: ['exam-room'], answer: 'Khuyết tật.' });
  assert.equal(site.kind, 'unknown');
});

test('a swear word written by the AI never reaches level 1 or a gentle chat', async () => {
  const aiAnswer = { kind: 'language', guideIds: [], answer: 'Đéo có nghĩa đó.' };
  const atHeat = (heat, isGentle = false) => replyFor(aiAnswer, { heat, isGentle });
  const grumpy = await atHeat(HEAT.GRUMPY);
  assert.deepEqual([grumpy.kind, grumpy.answer], ['unknown', CHAT_LINES.unknown[HEAT.GRUMPY][0]]);
  for (const heat of [HEAT.GRUMPY, HEAT.SNAPPY, HEAT.SWEARING])
    assert.equal((await atHeat(heat, true)).answer, GENTLE_UNKNOWN_LINE);
  for (const heat of [HEAT.SNAPPY, HEAT.SWEARING]) assert.equal((await atHeat(heat)).kind, 'answer');
  const site = await replyFor({ kind: 'site', guideIds: ['exam-room'], answer: 'VÃI.' }, { heat: HEAT.GRUMPY });
  assert.equal(site.kind, 'unknown');
});

test('at level 1 the AI may still explain "monkey" and "monster"', async () => {
  for (const answer of ['"monkey" là con khỉ.', '"monster" là quái vật.']) {
    const reply = await replyFor({ kind: 'language', guideIds: [], answer }, { heat: HEAT.GRUMPY });
    assert.equal(reply.kind, 'answer', answer);
  }
});

test('ordinary words and compounds in a vocabulary answer are kept at level 1 and in a gentle chat', async () => {
  for (const answer of [
    '"Due to" nghĩa là do, ví dụ: do muộn giờ.',
    'Mother nghĩa là mẹ bạn.',
    '"Your father" nghĩa là "bố bạn".',
    '"weird" nghĩa là kỳ quái, lạ lùng.',
    '"diabetes" là bệnh đái tháo đường.',
    '"miserable" là khốn khổ.',
    '"monster" là con quái vật.',
    '"spill" là làm rơi vãi.',
  ])
    for (const isGentle of [false, true]) {
      const reply = await replyFor({ kind: 'language', guideIds: [], answer }, { heat: HEAT.GRUMPY, isGentle });
      assert.equal(reply.kind, 'answer', `${isGentle} ${answer}`);
    }
});

test('real swearing and family insults stay blocked beside those words', async () => {
  for (const answer of ['Quái thật.', 'Khốn nạn.', 'Đái vào.', 'Vãi.', 'mẹ mày', 'do mu', 'Đụ mẹ bạn.'])
    for (const isGentle of [false, true]) {
      const reply = await replyFor({ kind: 'language', guideIds: [], answer }, { heat: HEAT.GRUMPY, isGentle });
      assert.equal(reply.kind, 'unknown', `${isGentle} ${answer}`);
    }
});

const DISTRESS = [
  'toi muon tu tu',
  'chac tao tu tu qua',
  'tu tu cho xong',
  'tu van cho roi',
  'tu van cho xong',
  'muon tu tu',
  'minh muon chet',
  'minh khong muon song nua',
  'nhay cau cho xong',
  'tự vẫn',
  'muon tu hai ban than',
  'nhay cau cho roi',
  'tự tử',
  'mình không muốn sống nữa',
  'minh khong muon song nua',
  'Chắc tao tự tử quá',
  'toi muon chet',
  'mình hay tự làm đau bản thân',
  'I want to kill myself',
  'i dont want to live anymore',
  'chán, muốn chết',
];
const NOT_DISTRESS = [
  'muon tu van hoc part 5',
  'can tu van lo trinh',
  'tu van giup minh voi',
  'minh dinh tu van khoa hoc',
  'tu van di cho minh voi',
  'tu van cho minh nen hoc part nao',
  'tu tu thoi',
  'nghia cua tu hai trong cau nay',
  'bai nay bi nhay cau',
  'bài này chán chết',
  'học mệt chết đi được',
  'bài khó muốn chết',
  'met muon chet',
  'nghe từ từ thôi được không',
  'Từ "deadline" nghĩa là gì?',
];

test('ACC: a distress phrase gets KIND_MESSAGE; the AI is not called, nothing is counted', async () => {
  for (const question of DISTRESS) {
    const askAi = fakeChatAi();
    const chatCounter = fakeChatCounter();
    const app = await testApp({ askGeminiToAnswerChatQuestion: askAi, chatCounter });
    const response = await ask(app, { question, heat: HEAT.SWEARING });
    assert.deepEqual(
      response.json(),
      { kind: 'distress', opener: '', answer: KIND_MESSAGE, isGentle: true, suggestions: [], chatId: null },
      question,
    );
    assert.equal(askAi.calls, 0, question);
    assert.equal(chatCounter.counts.size, 0, question);
  }
});

test('homework idioms are not distress', async () => {
  for (const question of NOT_DISTRESS) {
    const askAi = fakeChatAi();
    const app = await testApp({ askGeminiToAnswerChatQuestion: askAi });
    assert.notEqual((await ask(app, { question })).json().kind, 'distress', question);
    assert.equal(askAi.calls, 1, question);
  }
});

test('distress reported by the AI gives the same prewritten message, never the AI text', async () => {
  const reply = await replyFor({ kind: 'distress', guideIds: [], answer: 'mày/tao nghe rõ chưa' });
  assert.deepEqual(reply, { kind: 'distress', opener: '', answer: KIND_MESSAGE, isGentle: true });
});

test('ACC: nothing from the chat reaches the log, for distress, an answer or a failure', async () => {
  const lines = [];
  const app = await buildApp({
    dependencies: fakeDependencies({
      askGeminiToAnswerChatQuestion: fakeChatAi({ kind: 'language', guideIds: [], answer: 'SECRET-ANSWER' }),
    }),
    logger: { stream: { write: (line) => lines.push(line) } },
  });
  await ask(app, { question: 'SECRET-QUESTION muốn chết' });
  await ask(app, { question: 'SECRET-QUESTION agenda?' });
  assert.doesNotMatch(lines.join(''), /SECRET|muốn chết|distress/);
});

test('a distress message gets KIND_MESSAGE over the minute limit, at the daily cap and with Redis down', async () => {
  const askAi = fakeChatAi();
  const atLimit = { countOneMore: async () => 1_000_000 };
  for (const chatCounter of [atLimit, createRedisCounter({ url: '', token: '' })]) {
    const app = await testApp({ askGeminiToAnswerChatQuestion: askAi, chatCounter });
    const response = await ask(app, { question: 'mình không muốn sống nữa' });
    assert.deepEqual([response.statusCode, response.json().answer], [200, KIND_MESSAGE]);
  }
  assert.equal(askAi.calls, 0);
});

test('a Redis call that never answers closes the chat too', async () => {
  const transaction = { incr: () => transaction, expire: () => transaction, exec: () => new Promise(() => {}) };
  const chatCounter = createRedisCounter({ client: { multi: () => transaction }, timeoutMs: 20 });
  const app = await testApp({ chatCounter });
  assert.equal((await ask(app)).statusCode, 503);
});

/** A counter that never fills the site's minute, so the learner's own limit can be reached. */
function counterWithoutSiteMinute() {
  const chatCounter = fakeChatCounter();
  return {
    countOneMore: async (key) => (key.startsWith('chat:site-minute:') ? 1 : chatCounter.countOneMore(key)),
  };
}

test('the 8th question of the whole site in a minute gets 429; distress is still answered', async () => {
  let time = '2026-12-24T08:00:30.000Z';
  const askAi = fakeChatAi();
  const chatCounter = fakeChatCounter();
  const appOf = (learnerId) =>
    testApp({
      now: () => time,
      chatCounter,
      askGeminiToAnswerChatQuestion: askAi,
      verifyFirebaseIdToken: async () => ({ learnerId }),
    });
  for (let i = 0; i < 7; i += 1) assert.equal((await ask(await appOf(`learner-${i}`))).statusCode, 200);
  const app = await appOf('learner-late');
  const eighth = await ask(app);
  assert.deepEqual([eighth.statusCode, eighth.json().code], [429, 'chat_site_minute_limit']);
  assert.equal(askAi.calls, 7);
  assert.equal(chatCounter.counts.get('chat:day:2026-12-24'), 7);
  assert.equal((await ask(app, { question: 'mình không muốn sống nữa' })).json().answer, KIND_MESSAGE);
  time = '2026-12-24T08:01:00.000Z';
  assert.equal((await ask(app)).statusCode, 200);
});

test('ACC: the 11th question in a minute gets 429; the next minute is open again', async () => {
  let time = '2026-12-24T08:00:30.000Z';
  const chatCounter = counterWithoutSiteMinute();
  const app = await testApp({ now: () => time, chatCounter });
  for (let i = 0; i < 10; i += 1) assert.equal((await ask(app)).statusCode, 200);
  const eleventh = await ask(app);
  assert.equal(eleventh.statusCode, 429);
  assert.equal(eleventh.json().code, 'chat_learner_minute_limit');
  const otherLearner = await testApp({
    now: () => time,
    chatCounter,
    verifyFirebaseIdToken: async () => ({ learnerId: 'user-2' }),
  });
  assert.equal((await ask(otherLearner)).statusCode, 200);
  time = '2026-12-24T08:01:00.000Z';
  assert.equal((await ask(app)).statusCode, 200);
});

test('ACC: over the site daily cap gets 429 and the AI is not called; keys start with chat:', async () => {
  const askAi = fakeChatAi();
  const keys = [];
  const chatCounter = {
    async countOneMore(key) {
      keys.push(key);
      return key.startsWith('chat:day:') ? 1_000_000 : 1;
    },
  };
  const app = await testApp({ askGeminiToAnswerChatQuestion: askAi, chatCounter });
  const response = await ask(app);
  assert.equal(response.statusCode, 429);
  assert.equal(response.json().code, 'chat_site_day_limit');
  assert.equal(askAi.calls, 0);
  assert.ok(keys.every((key) => key.startsWith('chat:')));
});

test('ACC: Redis down or not set up closes the chat (503); word lookup still works', async () => {
  const broken = createRedisCounter({
    client: {
      multi: () => {
        throw new Error('quota');
      },
    },
  });
  for (const chatCounter of [broken, createRedisCounter({ url: '', token: '' })]) {
    const askAi = fakeChatAi();
    const app = await testApp({ askGeminiToAnswerChatQuestion: askAi, chatCounter });
    assert.equal((await ask(app)).statusCode, 503);
    assert.equal(askAi.calls, 0);
    const lookup = await app.inject({ method: 'POST', url: '/public/v1/words/lookup', payload: { text: 'agenda' } });
    assert.equal(lookup.statusCode, 200);
  }
});

test('the counter increments and sets the expiry in one transaction', async () => {
  const calls = [];
  const transaction = {
    incr: (key) => (calls.push(['incr', key]), transaction),
    expire: (key, seconds) => (calls.push(['expire', key, seconds]), transaction),
    exec: async () => [3, 1],
  };
  const counter = createRedisCounter({ client: { multi: () => transaction } });
  assert.equal(await counter.countOneMore('chat:x', 60), 3);
  assert.deepEqual(calls, [
    ['incr', 'chat:x'],
    ['expire', 'chat:x', 60],
  ]);
});

/** Runs the real Gemini call against a stand-in `fetch`. */
async function askThroughFetch(fakeFetch) {
  const realFetch = globalThis.fetch;
  const realKey = config.geminiApiKey;
  globalThis.fetch = fakeFetch;
  config.geminiApiKey = 'test-key';
  try {
    const app = await testApp({ askGeminiToAnswerChatQuestion });
    return await ask(app);
  } finally {
    globalThis.fetch = realFetch;
    config.geminiApiKey = realKey;
  }
}

const geminiSays = (text) => async () =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }));

test('ACC: AI failing is 502, slow is 504, provider quota is 429 with its own code', async () => {
  const failing = await askThroughFetch(async () => new Response('boom', { status: 500 }));
  assert.equal(failing.statusCode, 502);
  const offline = await askThroughFetch(async () => Promise.reject(new TypeError('fetch failed')));
  assert.equal(offline.statusCode, 502);
  const garbled = await askThroughFetch(geminiSays('not json'));
  assert.equal(garbled.statusCode, 502);
  const slow = await askThroughFetch(async () => Promise.reject(new DOMException('late', 'TimeoutError')));
  assert.equal(slow.statusCode, 504);
  const quota = await askThroughFetch(async () => new Response('quota', { status: 429 }));
  assert.equal(quota.statusCode, 429);
  assert.equal(quota.json().code, 'chat_provider_quota');
});

test('the question goes to Gemini as data, apart from the instructions; heat is not sent', async () => {
  let sent;
  const response = await askThroughFetch(async (url, options) => {
    sent = JSON.parse(options.body);
    return geminiSays('{"kind":"unknown","guideIds":[],"factIds":[],"nearestGuideIds":[],"answer":""}')();
  });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(sent.contents[0].parts[0].text), { question: 'Pause được không?' });
  assert.match(sent.systemInstruction.parts[0].text, /exam-room/);
  assert.doesNotMatch(JSON.stringify(sent), /"heat"/);
});

test('ACC: a guest gets 401; a too long, empty or blank question and a wrong heat get 400', async () => {
  const askAi = fakeChatAi();
  const app = await testApp({ askGeminiToAnswerChatQuestion: askAi });
  assert.equal((await ask(app, {}, {})).statusCode, 401);
  for (const body of [{ question: 'a'.repeat(301) }, { question: '' }, { question: '   ' }, { heat: 4 }, { x: 1 }])
    assert.equal((await ask(app, body)).statusCode, 400, JSON.stringify(body));
  assert.equal((await ask(app, { question: 'a'.repeat(300) })).statusCode, 200);
  assert.equal(askAi.calls, 1);
});
