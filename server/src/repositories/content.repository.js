// Lesson and test content (written by scripts/push-content.mjs and push-exam.mjs, never by the API).
// Reads are kept in memory for a short time: every learner reads the same docs.

import { CONTENT_MAX_AGE_SECONDS } from '../middleware/cacheHeaders.js';

export function contentRepository(db, { maxAgeMs = CONTENT_MAX_AGE_SECONDS * 1000, now = Date.now } = {}) {
  const cache = new Map(); // key → { at, value }

  const remember = async (key, read) => {
    const hit = cache.get(key);
    if (hit && now() - hit.at < maxAgeMs) return hit.value;
    const value = await read();
    cache.set(key, { at: now(), value });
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

    vocabularyPhases: () => remember('phases', async () => (await db().collection('meta').doc('vocabulary-phase').get()).data()?.phases || {}),

    vocabularyIndex: (phase) => remember(`index/${phase}`, async () => (await db().collection('meta').doc(`vocabulary-${phase}`).get()).data()?.words || []),
  };
}
