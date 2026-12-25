// In-memory stand-ins for Firestore repositories, Firebase Auth, Gemini, the shared cache and the clock.

export const USER = {
  learnerId: 'user-1',
  email: 'learner@example.com',
  name: 'Lan Anh',
  picture: 'https://example.com/me.png',
};
export const USER_TOKEN = 'good-token';
export const NOW = '2026-12-19T08:00:00.000Z';

/** Every dependency of the app as a fake; `overrides` replaces some of them (a seeded store, a real repository over a stub). */
export function fakeDependencies(overrides = {}) {
  return {
    verifyFirebaseIdToken: fakeVerifyFirebaseIdToken,
    askGeminiToExplainWord: fakeGemini(),
    askGeminiToAnswerChatQuestion: fakeChatAi(),
    chatCounter: fakeChatCounter(),
    chatRepository: fakeChatRepository(),
    limitCounter: fakeChatCounter(),
    roomRepository: fakeRoomRepository(),
    findPronunciationAudioUrls: fakeFindPronunciationAudioUrls,
    now: () => NOW,
    random: Math.random,
    apiKeyRepository: fakeApiKeyRepository(),
    wordRepository: fakeWordRepository(),
    contentRepository: fakeContentRepository(),
    customerRepository: fakeCustomerRepository(),
    progressRepository: fakeProgressRepository(),
    themeRepository: fakeThemeRepository(),
    ...overrides,
  };
}

function fakeVerifyFirebaseIdToken(token) {
  return Promise.resolve(token === USER_TOKEN ? USER : null);
}

export function fakeApiKeyRepository(docs = new Map()) {
  return {
    docs,
    async readKeyDocumentOfLearner(learnerId) {
      return docs.get(learnerId) || null;
    },
    async writeKeyHashOfLearner(learnerId, keyHash, createdAt) {
      docs.set(learnerId, { keyHash, createdAt });
    },
    async findLearnerIdByKeyHash(keyHash) {
      return [...docs].find(([, keyDocument]) => keyDocument.keyHash === keyHash)?.[0] || null;
    },
  };
}

export const authHeader = { authorization: `Bearer ${USER_TOKEN}` };

function fakeWordRepository(docs = new Map()) {
  const storeKey = (learnerId, wordId) => `${learnerId}/${wordId}`;
  return {
    docs,
    async readSavedWordDocument(learnerId, wordId) {
      return docs.has(storeKey(learnerId, wordId)) ? { ...docs.get(storeKey(learnerId, wordId)) } : null;
    },
    async writeSavedWordDocument(learnerId, wordId, data) {
      docs.set(storeKey(learnerId, wordId), { ...data });
    },
    async updateSavedWordFields(learnerId, wordId, fields) {
      docs.set(storeKey(learnerId, wordId), { ...docs.get(storeKey(learnerId, wordId)), ...fields });
    },
  };
}

/** Gemini stand-in: gives the base form "reluctant" for "reluctantly", the text itself otherwise. Counts calls. */
function fakeGemini() {
  const ask = async (text) => {
    ask.calls += 1;
    const word = text.toLowerCase() === 'reluctantly' ? 'reluctant' : text.toLowerCase();
    return {
      word,
      pos: 'adj',
      ipaUk: '/x/',
      ipaUs: '/x/',
      meaningVi: `nghĩa của ${word}`,
      exampleEn: 'An example.',
      exampleVi: 'Một ví dụ.',
    };
  };
  ask.calls = 0;
  return ask;
}

/** Chat AI stand-in: always gives `aiAnswer`. Counts calls. */
export function fakeChatAi(
  aiAnswer = { kind: 'language', guideIds: [], factIds: [], nearestGuideIds: [], answer: 'Một câu trả lời.' },
) {
  const ask = async () => {
    ask.calls += 1;
    return aiAnswer;
  };
  ask.calls = 0;
  return ask;
}

/** The chat's Redis counter over a Map (expiry ignored: the keys name their time window). */
export function fakeChatCounter(counts = new Map()) {
  return {
    counts,
    async countOneMore(key) {
      counts.set(key, (counts.get(key) || 0) + 1);
      return counts.get(key);
    },
  };
}

/** `chat/{chatId}` over a Map: it only stores and returns, ranging and sorting by the field it is asked for. */
export function fakeChatRepository(documents = new Map()) {
  return {
    documents,
    async createChatDocument(data) {
      const chatId = `chat${documents.size + 1}`;
      documents.set(chatId, structuredClone(data));
      return chatId;
    },
    // Read, build and write without a pause in between, as a transaction does.
    async updateChatDocument(chatId, buildNextDocument) {
      const nextDocument = buildNextDocument(structuredClone(documents.get(chatId) ?? null));
      if (nextDocument) documents.set(chatId, structuredClone(nextDocument));
      return Boolean(nextDocument);
    },
    async readChatDocument(chatId) {
      return structuredClone(documents.get(chatId) ?? null);
    },
    async deleteChatDocument(chatId) {
      documents.delete(chatId);
    },
    async listChatDocumentsInRange({ field, from, below, limit, fields }) {
      return [...documents]
        .filter(([, data]) => data[field] >= from && data[field] < below)
        .sort((a, b) => (a[1][field] < b[1][field] ? 1 : -1))
        .slice(0, limit)
        .map(([chatId, data]) => ({ id: chatId, ...Object.fromEntries(fields.map((name) => [name, data[name]])) }));
    },
  };
}

/** `rooms/{roomId}` over a Map: it only stores and returns. */
export function fakeRoomRepository(documents = new Map()) {
  return {
    documents,
    async createRoomDocument(buildDocument) {
      const roomId = `room${documents.size + 1}`;
      const document = buildDocument(roomId);
      documents.set(roomId, structuredClone(document));
      return { roomId, document };
    },
    async readRoomDocument(roomId) {
      return structuredClone(documents.get(roomId) ?? null);
    },
    // Read, build and write without a pause in between, as a transaction does.
    async updateRoomDocument(roomId, buildNextDocument) {
      const current = structuredClone(documents.get(roomId) ?? null);
      const nextDocument = buildNextDocument(current);
      if (nextDocument) documents.set(roomId, structuredClone(nextDocument));
      return nextDocument ?? current;
    },
  };
}

const fakeFindPronunciationAudioUrls = async () => ({ us: 'https://example.com/us.mp3' });

const VOCABULARY = [
  { id: 'd1-v01', word: 'agenda' },
  { id: 'd1-v02', word: 'budget' },
  { id: 'd1-v03', word: 'invoice' },
];

const EXAM_PAPERS = [
  {
    form: 'ets-2',
    no: 2,
    year: 2024,
    schemaVersion: 2,
    sets: [
      { id: 'ets-2-p5-101', questions: [{ id: 'q101', no: 101, part: 5, answer: 'B', stem: 'A secret ___ stem' }] },
    ],
  },
  { form: 'ets-1', no: 1, schemaVersion: 1, sets: [] },
];

export function fakeContentRepository() {
  const calls = { days: 0 };
  return {
    calls,
    async listDayDocuments() {
      calls.days += 1;
      return [{ slug: 'day-1', title: 'Day 1' }];
    },
    async readBundleDocument(slug) {
      return slug === 'day-1' ? { day: { slug }, vocabulary: { items: [1, 2] }, builtAt: 'x', sourceHash: 'y' } : null;
    },
    async readLegacyDayDocuments(slug) {
      return slug === 'day-old' ? { day: { slug }, vocabulary: { items: [1] } } : null;
    },
    async listExamDocuments() {
      return [{ form: 'ets-1' }];
    },
    async readValueMadeFromExamDocuments(cacheKey, makeFromPapers) {
      return makeFromPapers(EXAM_PAPERS);
    },
    async listExamForms() {
      return ['ets-1'];
    },
    async readExamDocument(form) {
      return form === 'ets-1'
        ? { form, questions: Array.from({ length: 200 }, (_, i) => ({ no: i + 1, text: 'x'.repeat(200) })) }
        : null;
    },
    async listVocabularyDocumentsAfterId(limit, after) {
      return VOCABULARY.filter((w) => !after || w.id > after).slice(0, limit);
    },
    async readVocabularyDocumentsByIds(ids) {
      return ids.includes('d1-v01') ? [{ id: 'd1-v01', word: 'agenda' }] : [];
    },
    async findVocabularyDocumentByWordText(spellings) {
      return spellings.includes('agenda') ? { id: 'd1-v01', word: 'agenda' } : null;
    },
  };
}

function fakeCustomerRepository(docs = new Map()) {
  return {
    docs,
    async readCustomerDocument(learnerId) {
      return docs.has(learnerId) ? { uid: learnerId, ...docs.get(learnerId) } : null;
    },
    async mergeCustomerFields(learnerId, { set = {}, remove = [] }) {
      const next = { ...(docs.get(learnerId) || {}) };
      for (const [key, value] of Object.entries(set))
        next[key] = isMap(value) && isMap(next[key]) ? { ...next[key], ...value } : value; // a map merges key by key, like Firestore
      for (const key of remove) delete next[key];
      docs.set(learnerId, next);
    },
    async listCustomerDocumentsSortedBy({ orderBy, direction = 'desc', limit }) {
      const sign = direction === 'desc' ? -1 : 1;
      return [...docs]
        .filter(([, d]) => orderBy in d)
        .sort((a, b) => sign * (a[1][orderBy] < b[1][orderBy] ? -1 : a[1][orderBy] > b[1][orderBy] ? 1 : 0))
        .slice(0, limit)
        .map(([learnerId, d]) => ({ uid: learnerId, ...d }));
    },
    async countCustomerDocumentsSortedBefore({ orderBy, direction = 'desc', value, learnerId }) {
      const isBefore = (a, b) => (direction === 'desc' ? a > b : a < b);
      return [...docs].filter(
        ([id, d]) => orderBy in d && (isBefore(d[orderBy], value) || (d[orderBy] === value && isBefore(id, learnerId))),
      ).length;
    },
  };
}

/** Progress store keyed "collection/id"; each write call gets one increasing fake server time shared by all its docs (like one batch). */
export function fakeProgressRepository() {
  const docs = new Map();
  let clock = 1_000_000;
  const markOf = (t) => `${Math.floor(t / 1000)}.${String((t % 1000) * 1_000_000).padStart(9, '0')}`;
  const order = (mark) => {
    const [s, n] = mark.split('.');
    return BigInt(s) * 1_000_000_000n + BigInt(n);
  };
  const docsOf = (learnerId, name) =>
    [...docs]
      .map(([key, { syncedAt, ...data }]) => ({
        owner: key.split('/')[0],
        name: key.split('/')[1],
        id: key.split('/')[2],
        mark: markOf(syncedAt),
        data,
      }))
      .filter((storedDocument) => storedDocument.owner === learnerId && storedDocument.name === name)
      .sort((a, b) => (order(a.mark) < order(b.mark) ? -1 : order(a.mark) > order(b.mark) ? 1 : a.id < b.id ? -1 : 1));
  const newerThan = (mark) => (storedDocument) => !mark || order(storedDocument.mark) > order(mark);
  return {
    docs,
    async readDocumentsChangedSince(learnerId, name, { since = null, after = null, limit = null } = {}) {
      let found = docsOf(learnerId, name);
      if (since && !after) found = found.filter(newerThan(since));
      if (after)
        found = found.filter(
          (storedDocument) =>
            order(storedDocument.mark) > order(after.syncedAt) ||
            (storedDocument.mark === after.syncedAt && storedDocument.id > after.docId),
        );
      if (limit) found = found.slice(0, limit);
      return found.map((storedDocument) => ({
        id: storedDocument.id,
        data: storedDocument.data,
        syncedAt: storedDocument.mark,
      }));
    },
    async mergeDocuments(learnerId, writes) {
      clock += 1;
      for (const { collection, id, data } of writes) {
        const key = `${learnerId}/${collection}/${id}`;
        docs.set(key, { ...(docs.get(key) || {}), ...data, syncedAt: clock });
      }
    },
    async listDocumentIdsWhereFieldEquals(learnerId, name, field, value) {
      return [...docs]
        .filter(([key, d]) => key.startsWith(`${learnerId}/${name}/`) && d[field] === value)
        .map(([key]) => key.split('/')[2]);
    },
    async countDocumentsWhereFieldEquals(learnerId, name, field, value) {
      return [...docs].filter(([key, d]) => key.startsWith(`${learnerId}/${name}/`) && d[field] === value).length;
    },
  };
}

/** `meta/theme` as one stored value: `{ event }` or null. */
function fakeThemeRepository(stored = null) {
  return {
    async readThemeDocument() {
      return stored;
    },
    async writeThemeDocument(event) {
      stored = { event };
    },
  };
}

/** The shared cache (integrations/redis.js) over a Map; records the lifetime of each write. */
export function fakeSharedCache(store = new Map()) {
  return {
    store,
    ttls: [],
    async get(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async set(key, value, ttl) {
      store.set(key, value);
      this.ttls.push(ttl);
    },
  };
}

const isMap = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
