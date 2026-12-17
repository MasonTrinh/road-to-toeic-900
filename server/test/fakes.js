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
    async vocabularyPhases() { return { 'd1-v01': 1 }; },
    async vocabularyIndex(phase) { return phase === 1 ? [{ id: 'd1-v01', word: 'agenda' }] : []; },
  };
}

export function fakeCustomerRepository(docs = new Map()) {
  return {
    docs,
    async get(uid) { return docs.get(uid) || null; },
    async merge(uid, patch) {
      const next = { ...(docs.get(uid) || {}) };
      for (const [key, value] of Object.entries(patch)) if (value === null) delete next[key]; else next[key] = value;
      docs.set(uid, next);
    },
    async topScores(max) {
      return [...docs].filter(([, d]) => 'score' in d).sort((a, b) => b[1].score - a[1].score).slice(0, max).map(([uid, d]) => ({ uid, name: d.name, photo: d.photo, score: d.score }));
    },
  };
}

/** Progress store keyed "collection/id"; each write gets an increasing fake server time. */
export function fakeProgressRepository() {
  const docs = new Map();
  let clock = 1_000_000;
  const cursorOf = (t) => `${Math.floor(t / 1000)}.${String((t % 1000) * 1_000_000).padStart(9, '0')}`;
  return {
    docs,
    async changesSince(uid, cursor) {
      const rows = { vocabulary: [], words: [], answers: [], dictation: [], exams: [] };
      let newest = cursor;
      for (const [key, { syncedAt, ...data }] of docs) {
        const [owner, collection, id] = key.split('/');
        const at = cursorOf(syncedAt);
        if (owner !== uid || (cursor && at <= cursor)) continue;
        rows[collection].push({ id, ...data });
        if (!newest || at > newest) newest = at;
      }
      return { rows, cursor: newest };
    },
    async write(uid, writes) {
      for (const { collection, id, data } of writes) {
        clock += 1;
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
