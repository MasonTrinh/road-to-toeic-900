// SHAPE of progress on Firestore ⇄ the flat progress store the app renders from.
// No imports, on purpose, so `node` can run it in scripts/test-progress-shape.mjs.
//
// Each ENTRY is its own learner document, keyed by item id, NOT by lesson, so
// moving an item to another lesson keeps its progress:
//
//   progress/{uid}/vocabulary/{wordId}  { status?, statusAt?, star?, starAt?, updatedAt, syncedAt }
//   progress/{uid}/words/{wordId}       CONTENT of learner-saved words, id `my-<word>`:
//     { word, pos, ipa{uk,us}, meaningVi, example{en,vi}, voice{us?,uk?}, context, createdAt,
//       deleted, updatedAt, syncedAt }  (memory status and star stay in `vocabulary/{wordId}`)
//   progress/{uid}/answers/{questionId} { picked, correct, tries, updatedAt, syncedAt }
//   progress/{uid}/dictation/{id}       { lines, updatedAt, syncedAt }
//   progress/{uid}/exams/{attemptId}    { startedAt, attempt, updatedAt, syncedAt }
//
// `updatedAt` is device time of the edit (for merging), `syncedAt` is SERVER time of the write (so
// other devices pull only new data: `where syncedAt > cursor`). Docs are never deleted: unstar is
// `star: false`, "relearn" is `status: null`. A tombstone is still a value, so merging stays correct.
//
// Directly queryable: vocabulary where star == true · vocabulary where status == 'unknown' ·
// answers where correct == false · exams orderBy startedAt.

/** Flat store bucket → Firestore collection. `vocab` and `star` share the word doc. */
export const COLLECTION_OF = { vocab: 'vocabulary', star: 'vocabulary', word: 'words', listen: 'answers', dictation: 'dictation', exams: 'exams' };
export const COLLECTIONS = ['vocabulary', 'words', 'answers', 'dictation', 'exams'];

const WORD_FIELDS = ['word', 'pos', 'ipa', 'meaningVi', 'example', 'voice', 'context', 'createdAt'];

const split = (key) => {
  const i = key.indexOf('/');
  return [key.slice(0, i), key.slice(i + 1)];
};
const later = (a, b) => (a && b ? (a > b ? a : b) : a || b || '');

/** Every key of a progress store: ["vocab/d1-v01", "star/d1-v01", …]. */
export function allKeys(state) {
  return ['vocab', 'star', 'word', 'listen', 'dictation', 'exams'].flatMap((bucket) => Object.keys(state[bucket] || {}).map((id) => `${bucket}/${id}`));
}

/**
 * Docs to write for the edited keys: [{ collection, id, data }]. `vocab/x` and `star/x`
 * go into ONE word doc. `syncedAt` is not included; the service adds server time.
 */
export function docsFor(state, keys) {
  const docs = new Map();
  const doc = (collection, id) => {
    const k = `${collection}/${id}`;
    if (!docs.has(k)) docs.set(k, { collection, id, data: {} });
    return docs.get(k).data;
  };

  for (const key of keys) {
    const [bucket, id] = split(key);
    const value = state[bucket]?.[id];
    const at = state.at?.[key] || state.updatedAt || new Date().toISOString();
    if (value === undefined) continue;

    if (bucket === 'vocab') {
      const d = doc('vocabulary', id);
      Object.assign(d, { status: value ?? null, statusAt: at, updatedAt: later(d.updatedAt, at) });
    } else if (bucket === 'star') {
      const d = doc('vocabulary', id);
      Object.assign(d, { star: Boolean(value), starAt: at, updatedAt: later(d.updatedAt, at) });
    } else if (bucket === 'word') {
      // Deleting leaves a `deleted: true` tombstone, so other devices do not revive the word.
      Object.assign(doc('words', id), { ...value, deleted: !value, updatedAt: at });
    } else if (bucket === 'listen') {
      if (!value) continue;
      Object.assign(doc('answers', id), { picked: value.picked ?? null, correct: Boolean(value.correct), tries: value.tries || 0, updatedAt: at });
    } else if (bucket === 'dictation') {
      Object.assign(doc('dictation', id), { lines: value || [], updatedAt: at });
    } else if (bucket === 'exams') {
      if (!value) continue;
      Object.assign(doc('exams', id), { startedAt: value.id || id, attempt: value, updatedAt: at });
    }
  }
  return [...docs.values()];
}

/**
 * Build a (partial) progress store from the docs read: `{ vocabulary: [{id,…}], words, answers, dictation, exams }`.
 * Each entry keeps its own `at` stamp, so edits to different things on two devices merge correctly.
 */
export function stateFromDocs({ vocabulary = [], words = [], answers = [], dictation = [], exams = [] } = {}) {
  const state = { vocab: {}, star: {}, word: {}, listen: {}, dictation: {}, exams: {}, at: {}, updatedAt: '' };
  const seen = (stamp) => { state.updatedAt = later(state.updatedAt, stamp); };

  for (const d of vocabulary) {
    if ('status' in d) { state.vocab[d.id] = d.status; state.at[`vocab/${d.id}`] = d.statusAt || d.updatedAt; }
    if ('star' in d) { state.star[d.id] = d.star; state.at[`star/${d.id}`] = d.starAt || d.updatedAt; }
    seen(d.updatedAt);
  }
  for (const d of words) {
    state.word[d.id] = d.deleted ? null : Object.fromEntries(WORD_FIELDS.filter((field) => field in d).map((field) => [field, d[field]]));
    state.at[`word/${d.id}`] = d.updatedAt;
    seen(d.updatedAt);
  }
  for (const d of answers) {
    state.listen[d.id] = { picked: d.picked, correct: d.correct, tries: d.tries };
    state.at[`listen/${d.id}`] = d.updatedAt;
    seen(d.updatedAt);
  }
  for (const d of dictation) {
    state.dictation[d.id] = d.lines || [];
    state.at[`dictation/${d.id}`] = d.updatedAt;
    seen(d.updatedAt);
  }
  for (const d of exams) {
    const id = d.attempt?.id || d.id;
    state.exams[id] = d.attempt;
    state.at[`exams/${id}`] = d.updatedAt;
    seen(d.updatedAt);
  }
  return state;
}

/**
 * Of the candidate keys, those that REALLY need writing: missing on cloud, or edited later locally.
 * `local` is the merged store; `remote` is what was just pulled.
 */
export function planPush(local, remote, candidates) {
  return candidates.filter((key) => {
    const [bucket, id] = split(key);
    if (local[bucket]?.[id] === undefined) return false;
    if (remote[bucket]?.[id] === undefined) return true;
    return (local.at?.[key] || '') > (remote.at?.[key] || '');
  });
}
