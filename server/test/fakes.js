// In-memory stand-ins for Firestore repositories, Firebase Auth, Gemini, the shared cache and the clock.

export const USER = {
  uid: 'user-1',
  email: 'learner@example.com',
  name: 'Lan Anh',
  picture: 'https://example.com/me.png',
};
export const USER_TOKEN = 'good-token';
export const NOW = '2026-12-19T08:00:00.000Z';

/** Every dependency of the app as a fake; `overrides` replaces some of them (a seeded store, a real repository over a stub). */
export function fakeDeps(overrides = {}) {
  return {
    verifyIdToken: fakeVerifyIdToken,
    askGemini: fakeGemini(),
    findVoice: fakeFindVoice,
    now: () => NOW,
    keyRepository: fakeKeyRepository(),
    wordRepository: fakeWordRepository(),
    contentRepository: fakeContentRepository(),
    customerRepository: fakeCustomerRepository(),
    progressRepository: fakeProgressRepository(),
    themeRepository: fakeThemeRepository(),
    ...overrides,
  };
}

function fakeVerifyIdToken(token) {
  return Promise.resolve(token === USER_TOKEN ? USER : null);
}

export function fakeKeyRepository(keys = new Map()) {
  const createdAt = new Map();
  return {
    keys,
    createdAt,
    async keyOf(uid) {
      return keys.get(uid) || null;
    },
    async saveKey(uid, key, created) {
      keys.set(uid, key);
      createdAt.set(uid, created);
    },
    async uidOfKey(key) {
      return [...keys].find(([, value]) => value === key)?.[0] || null;
    },
  };
}

export const authHeader = { authorization: `Bearer ${USER_TOKEN}` };

function fakeWordRepository(docs = new Map()) {
  const key = (uid, id) => `${uid}/${id}`;
  return {
    docs,
    async get(uid, id) {
      return docs.has(key(uid, id)) ? { ...docs.get(key(uid, id)) } : null;
    },
    async set(uid, id, data) {
      docs.set(key(uid, id), { ...data });
    },
    async update(uid, id, fields) {
      docs.set(key(uid, id), { ...docs.get(key(uid, id)), ...fields });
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

const fakeFindVoice = async () => ({ us: 'https://example.com/us.mp3' });

const VOCABULARY = [
  { id: 'd1-v01', word: 'agenda' },
  { id: 'd1-v02', word: 'budget' },
  { id: 'd1-v03', word: 'invoice' },
];

export function fakeContentRepository() {
  const calls = { days: 0 };
  return {
    calls,
    async listDays() {
      calls.days += 1;
      return [{ slug: 'day-1', title: 'Day 1' }];
    },
    async bundle(slug) {
      return slug === 'day-1' ? { day: { slug }, vocabulary: { items: [1, 2] }, builtAt: 'x', sourceHash: 'y' } : null;
    },
    async legacyDay(slug) {
      return slug === 'day-old' ? { day: { slug }, vocabulary: { items: [1] } } : null;
    },
    async listExams() {
      return [{ form: 'ets-1' }];
    },
    async exam(form) {
      return form === 'ets-1'
        ? { form, questions: Array.from({ length: 200 }, (_, i) => ({ no: i + 1, text: 'x'.repeat(200) })) }
        : null;
    },
    async vocabularyAfter(limit, after) {
      return VOCABULARY.filter((w) => !after || w.id > after).slice(0, limit);
    },
    async vocabularyByIds(ids) {
      return ids.includes('d1-v01') ? [{ id: 'd1-v01', word: 'agenda' }] : [];
    },
    async vocabularyByText(spellings) {
      return spellings.includes('agenda') ? { id: 'd1-v01', word: 'agenda' } : null;
    },
  };
}

function fakeCustomerRepository(docs = new Map()) {
  return {
    docs,
    async get(uid) {
      return docs.has(uid) ? { uid, ...docs.get(uid) } : null;
    },
    async save(uid, { set = {}, remove = [] }) {
      const next = { ...(docs.get(uid) || {}) };
      for (const [key, value] of Object.entries(set))
        next[key] = isMap(value) && isMap(next[key]) ? { ...next[key], ...value } : value; // a map merges key by key, like Firestore
      for (const key of remove) delete next[key];
      docs.set(uid, next);
    },
    async list({ orderBy, direction = 'desc', limit }) {
      const sign = direction === 'desc' ? -1 : 1;
      return [...docs]
        .filter(([, d]) => orderBy in d)
        .sort((a, b) => sign * (a[1][orderBy] < b[1][orderBy] ? -1 : a[1][orderBy] > b[1][orderBy] ? 1 : 0))
        .slice(0, limit)
        .map(([uid, d]) => ({ uid, ...d }));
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
  const docsOf = (uid, name) =>
    [...docs]
      .map(([key, { syncedAt, ...data }]) => ({
        owner: key.split('/')[0],
        name: key.split('/')[1],
        id: key.split('/')[2],
        mark: markOf(syncedAt),
        data,
      }))
      .filter((d) => d.owner === uid && d.name === name)
      .sort((a, b) => (order(a.mark) < order(b.mark) ? -1 : order(a.mark) > order(b.mark) ? 1 : a.id < b.id ? -1 : 1));
  const newerThan = (mark) => (d) => !mark || order(d.mark) > order(mark);
  return {
    docs,
    async readChanges(uid, name, { since = null, after = null, limit = null } = {}) {
      let found = docsOf(uid, name);
      if (since && !after) found = found.filter(newerThan(since));
      if (after)
        found = found.filter(
          (d) => order(d.mark) > order(after.syncedAt) || (d.mark === after.syncedAt && d.id > after.docId),
        );
      if (limit) found = found.slice(0, limit);
      return found.map((d) => ({ id: d.id, data: d.data, syncedAt: d.mark }));
    },
    async write(uid, writes) {
      clock += 1;
      for (const { collection, id, data } of writes) {
        const key = `${uid}/${collection}/${id}`;
        docs.set(key, { ...(docs.get(key) || {}), ...data, syncedAt: clock });
      }
    },
    async idsWhere(uid, name, field, value) {
      return [...docs]
        .filter(([key, d]) => key.startsWith(`${uid}/${name}/`) && d[field] === value)
        .map(([key]) => key.split('/')[2]);
    },
    async countWhere(uid, name, field, value) {
      return [...docs].filter(([key, d]) => key.startsWith(`${uid}/${name}/`) && d[field] === value).length;
    },
  };
}

/** `meta/theme` as one stored value: `{ event }` or null. */
function fakeThemeRepository(stored = null) {
  return {
    async get() {
      return stored;
    },
    async set(event) {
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
