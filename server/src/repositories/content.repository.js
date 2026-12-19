// Lesson and test content (written by scripts/push-content.mjs and push-exam.mjs, never by the API).
// Reads are kept in memory for a short time: every learner reads the same docs.
// `cache` (optional, see integrations/redis.js) is a second level shared by all server instances:
// memory → shared cache → Firestore.

import { FieldPath } from 'firebase-admin/firestore';
import { CONTENT_MAX_AGE_SECONDS } from '../rules/content.rules.js';

export function contentRepository(db, { maxAgeMs = CONTENT_MAX_AGE_SECONDS * 1000, now = Date.now, cache: sharedCache = null } = {}) {
  const cache = new Map(); // key → { at, value }

  const remember = async (key, read) => {
    const hit = cache.get(key);
    if (hit && now() - hit.at < maxAgeMs) return hit.value;
    const value = await readThroughSharedCache(key, read);
    cache.set(key, { at: now(), value });
    return value;
  };

  const readThroughSharedCache = async (key, read) => {
    const shared = await sharedCache?.get(key);
    if (shared !== null && shared !== undefined) return shared;
    const value = await read();
    if (sharedCache && isWorthSharing(value)) await sharedCache.set(key, value);
    return value;
  };

  return {
    listDays: () => remember('days', async () => (await db().collection('days').get()).docs.map((d) => d.data())),

    /** `{ day, <collection>: data, … }` from `bundles/{slug}`, else from the old `days/{slug}` + `collections/*`; null if missing. */
    dayFiles: (slug) => remember(`day/${slug}`, async () => {
      const bundle = await db().collection('bundles').doc(slug).get();
      if (bundle.exists) {
        const { builtAt, sourceHash, ...files } = bundle.data(); // build provenance, not a collection
        return files;
      }
      const day = await db().collection('days').doc(slug).get();
      if (!day.exists) return null;
      const files = { day: day.data() };
      (await db().collection('days').doc(slug).collection('collections').get()).forEach((d) => { files[d.id] = d.data(); });
      return files;
    }),

    listExams: () => remember('exams', async () => (await db().collection('exam').get()).docs.map((d) => d.data())),

    exam: (form) => remember(`exam/${form}`, async () => {
      const found = await db().collection('exam').doc(form).get();
      return found.exists ? found.data() : null;
    }),

    /** One page of the `vocabulary` collection in id order: `{ words, next }`; `next` is the last id, or null at the end. */
    vocabularyPage: (limit, after) => remember(`vocabulary/page/${limit}/${after || ''}`, async () => {
      let query = db().collection('vocabulary').orderBy(FieldPath.documentId()).limit(limit);
      if (after) query = query.startAfter(after);
      const docs = (await query.get()).docs;
      return { words: docs.map((d) => ({ id: d.id, ...d.data() })), next: docs.length === limit ? docs[docs.length - 1].id : null };
    }),

    /** The words with these ids (those that exist), in the order asked. */
    vocabularyByIds: (ids) => remember(`vocabulary/ids/${ids.join(',')}`, async () => {
      const docs = await db().getAll(...ids.map((id) => db().collection('vocabulary').doc(id)));
      return docs.filter((d) => d.exists).map((d) => ({ id: d.id, ...d.data() }));
    }),

    /** The word whose text is one of `spellings` (lookup in lessons); null if no lesson has it. */
    vocabularyByText: (spellings) => remember(`vocabulary/text/${spellings.join('|')}`, async () => {
      const found = await db().collection('vocabulary').where('word', 'in', spellings).limit(1).get();
      return found.empty ? null : { id: found.docs[0].id, ...found.docs[0].data() };
    }),
  };
}

// Missing or empty answers are not shared: a lesson published later would stay hidden until the cache expires.
function isWorthSharing(value) {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  return typeof value !== 'object' || Object.keys(value).length > 0;
}
