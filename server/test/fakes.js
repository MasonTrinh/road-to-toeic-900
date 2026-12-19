// In-memory stand-ins for Firestore repositories and Firebase Auth.

export const USER = { uid: 'user-1', email: 'learner@example.com', name: 'Lan Anh', picture: 'https://example.com/me.png' };
export const USER_TOKEN = 'good-token';

export function fakeVerifyIdToken(token) {
  return Promise.resolve(token === USER_TOKEN ? USER : null);
}

export function fakeKeyRepository(keys = new Map()) {
  return {
    keys,
    async keyOf(uid) { return keys.get(uid) || null; },
    async saveKey(uid, key) { keys.set(uid, key); },
    async uidOfKey(key) { return [...keys].find(([, value]) => value === key)?.[0] || null; },
  };
}

export const authHeader = { authorization: `Bearer ${USER_TOKEN}` };

export function fakeWordRepository(docs = new Map()) {
  const key = (uid, id) => `${uid}/${id}`;
  return {
    docs,
    async isSaved(uid, id) { const doc = docs.get(key(uid, id)); return Boolean(doc && doc.deleted !== true); },
    async save(uid, id, word) { docs.set(key(uid, id), { ...word }); },
    async markDeleted(uid, id, now) {
      const doc = docs.get(key(uid, id));
      if (!doc) return false;
      docs.set(key(uid, id), { ...doc, deleted: true, updatedAt: now });
      return true;
    },
  };
}

/** Gemini stand-in: gives the base form "reluctant" for "reluctantly", the text itself otherwise. Counts calls. */
export function fakeGemini() {
  const ask = async (text) => {
    ask.calls += 1;
    const word = text.toLowerCase() === 'reluctantly' ? 'reluctant' : text.toLowerCase();
    return { word, pos: 'adj', ipaUk: '/x/', ipaUs: '/x/', meaningVi: `nghĩa của ${word}`, exampleEn: 'An example.', exampleVi: 'Một ví dụ.' };
  };
  ask.calls = 0;
  return ask;
}

export const fakeFindVoice = async () => ({ us: 'https://example.com/us.mp3' });

export function fakeContentRepository() {
  const calls = { days: 0 };
  return {
    calls,
    async listDays() { calls.days += 1; return [{ slug: 'day-1', title: 'Day 1' }]; },
    async dayFiles(slug) { return slug === 'day-1' ? { day: { slug }, vocabulary: { items: [1, 2] } } : null; },
    async listExams() { return [{ form: 'ets-1' }]; },
    async exam(form) { return form === 'ets-1' ? { form, questions: Array.from({ length: 200 }, (_, i) => ({ no: i + 1, text: 'x'.repeat(200) })) } : null; },
    async vocabularyPage() { return { words: [{ id: 'd1-v01', word: 'agenda' }], next: null }; },
    async vocabularyByIds(ids) { return ids.includes('d1-v01') ? [{ id: 'd1-v01', word: 'agenda' }] : []; },
    async vocabularyByText(spellings) { return spellings.includes('agenda') ? { id: 'd1-v01', word: 'agenda' } : null; },
  };
}

export function fakeCustomerRepository(docs = new Map()) {
  return {
    docs,
    async get(uid) { return docs.get(uid) || null; },
    async merge(uid, patch) {
      const next = { ...(docs.get(uid) || {}) };
      for (const [key, value] of Object.entries(patch)) {
        if (value === null) delete next[key];
        else if (key === 'dayPercent') next[key] = { ...next[key], ...value }; // a map merges key by key, like Firestore
        else next[key] = value;
      }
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
  const COLLECTIONS = ['vocabulary', 'words', 'answers', 'dictation', 'exams'];
  const markOf = (t) => `${Math.floor(t / 1000)}.${String((t % 1000) * 1_000_000).padStart(9, '0')}`;
  const order = (mark) => { const [s, n] = mark.split('.'); return BigInt(s) * 1_000_000_000n + BigInt(n); };
  const docsOf = (uid, name) => [...docs]
    .map(([key, { syncedAt, ...data }]) => ({ owner: key.split('/')[0], name: key.split('/')[1], id: key.split('/')[2], mark: markOf(syncedAt), data }))
    .filter((d) => d.owner === uid && d.name === name)
    .sort((a, b) => (order(a.mark) < order(b.mark) ? -1 : order(a.mark) > order(b.mark) ? 1 : a.id < b.id ? -1 : 1));
  const newerThan = (mark) => (d) => !mark || order(d.mark) > order(mark);
  return {
    docs,
    async changesSince(uid, marks) {
      const rows = {};
      let newest = null;
      for (const name of COLLECTIONS) {
        rows[name] = docsOf(uid, name).filter(newerThan(marks[name])).map((d) => ({ id: d.id, ...d.data }));
        for (const mark of [marks[name], ...docsOf(uid, name).filter(newerThan(marks[name])).map((d) => d.mark)]) if (mark && (!newest || order(mark) > order(newest))) newest = mark;
      }
      return { rows, cursor: newest };
    },
    async changesPage(uid, { marks, after, limit }) {
      const rows = Object.fromEntries(COLLECTIONS.map((name) => [name, []]));
      const newMarks = { ...marks };
      let last = null;
      let remaining = limit;
      for (const name of COLLECTIONS.slice(after ? COLLECTIONS.indexOf(after.collection) : 0)) {
        const resumed = after && after.collection === name;
        const found = docsOf(uid, name).filter((d) => (resumed ? order(d.mark) > order(after.syncedAt) || (d.mark === after.syncedAt && d.id > after.docId) : newerThan(marks[name])(d)));
        const taken = found.slice(0, remaining);
        for (const d of taken) {
          rows[name].push({ id: d.id, ...d.data });
          last = { collection: name, syncedAt: d.mark, docId: d.id };
          newMarks[name] = d.mark;
        }
        remaining -= taken.length;
        if (found.length > taken.length) return { rows, marks: newMarks, last, more: true };
      }
      return { rows, marks: newMarks, last, more: false };
    },
    async write(uid, writes) {
      clock += 1;
      for (const { collection, id, data } of writes) {
        const key = `${uid}/${collection}/${id}`;
        docs.set(key, { ...(docs.get(key) || {}), ...data, syncedAt: clock });
      }
    },
    async scoreInputs(uid) {
      const mine = [...docs].filter(([key]) => key.startsWith(`${uid}/`));
      return {
        knownIds: mine.filter(([key, d]) => key.split('/')[1] === 'vocabulary' && d.status === 'known').map(([key]) => key.split('/')[2]),
        correctAnswers: mine.filter(([key, d]) => key.split('/')[1] === 'answers' && d.correct === true).length,
      };
    },
  };
}
