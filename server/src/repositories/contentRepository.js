// Lesson and test content (written by scripts/push-content.mjs and push-exam.mjs, never by the API).
// Reads are kept in memory for a short time: every learner reads the same docs.
// `cache` (optional, see integrations/redis.js) is a second level shared by all server instances:
// memory → shared cache → Firestore.

import { FieldPath } from 'firebase-admin/firestore';
import { CONTENT_MAX_AGE_SECONDS } from '../rules/contentRules.js';
import { documentDataOrNull, documentWithId } from './firestore.js';

export function contentRepository(
  firestoreDatabase,
  { maxAgeMs = CONTENT_MAX_AGE_SECONDS * 1000, now = Date.now, cache: sharedCache = null } = {},
) {
  const memoryCache = new Map(); // key → { at, value }

  const remember = async (key, readFromFirestore) => {
    const memoryEntry = memoryCache.get(key);
    if (memoryEntry && now() - memoryEntry.at < maxAgeMs) return memoryEntry.value;
    const value = await readThroughSharedCache(key, readFromFirestore);
    memoryCache.set(key, { at: now(), value });
    return value;
  };

  const readThroughSharedCache = async (key, readFromFirestore) => {
    const sharedValue = await sharedCache?.get(key);
    if (sharedValue !== null && sharedValue !== undefined) return sharedValue;
    const value = await readFromFirestore();
    if (sharedCache && isWorthSharing(value)) await sharedCache.set(key, value);
    return value;
  };

  return {
    listDayDocuments: () =>
      remember('days', async () =>
        (await firestoreDatabase().collection('days').get()).docs.map((snapshot) => snapshot.data()),
      ),

    /** The document `bundles/{daySlug}` as stored (including its build provenance); null if missing. */
    readBundleDocument: (daySlug) =>
      remember(`day/${daySlug}`, async () =>
        documentDataOrNull(await firestoreDatabase().collection('bundles').doc(daySlug).get()),
      ),

    /** A lesson from before bundles existed: `{ day, <collection>: data, … }` from `days/{daySlug}` + its `collections/*`; null if missing. */
    readLegacyDayDocuments: (daySlug) =>
      remember(`day/${daySlug}/legacy`, async () => {
        const day = documentDataOrNull(await firestoreDatabase().collection('days').doc(daySlug).get());
        if (!day) return null;
        const legacyDayFiles = { day };
        (await firestoreDatabase().collection('days').doc(daySlug).collection('collections').get()).forEach(
          (snapshot) => {
            legacyDayFiles[snapshot.id] = snapshot.data();
          },
        );
        return legacyDayFiles;
      }),

    listExamDocuments: () =>
      remember('exams', async () =>
        (await firestoreDatabase().collection('exam').get()).docs.map((snapshot) => snapshot.data()),
      ),

    readExamDocument: (examForm) =>
      remember(`exam/${examForm}`, async () =>
        documentDataOrNull(await firestoreDatabase().collection('exam').doc(examForm).get()),
      ),

    /** Up to `limit` words of the `vocabulary` collection in id order, starting after the word `afterWordId`. */
    listVocabularyDocumentsAfterId: (limit, afterWordId) =>
      remember(`vocabulary/after/${limit}/${afterWordId || ''}`, async () => {
        let query = firestoreDatabase().collection('vocabulary').orderBy(FieldPath.documentId()).limit(limit);
        if (afterWordId) query = query.startAfter(afterWordId);
        return (await query.get()).docs.map((snapshot) => documentWithId(snapshot));
      }),

    /** The words with these ids (those that exist), in the order asked. */
    readVocabularyDocumentsByIds: (vocabularyIds) =>
      remember(`vocabulary/ids/${vocabularyIds.join(',')}`, async () => {
        const snapshots = await firestoreDatabase().getAll(
          ...vocabularyIds.map((vocabularyId) => firestoreDatabase().collection('vocabulary').doc(vocabularyId)),
        );
        return snapshots.filter((snapshot) => snapshot.exists).map((snapshot) => documentWithId(snapshot));
      }),

    /** The word whose text is one of `spellings` (lookup in lessons); null if no lesson has it. */
    findVocabularyDocumentByWordText: (spellings) =>
      remember(`vocabulary/text/${spellings.join('|')}`, async () => {
        const found = await firestoreDatabase().collection('vocabulary').where('word', 'in', spellings).limit(1).get();
        return found.empty ? null : documentWithId(found.docs[0]);
      }),
  };
}

// Missing or empty answers are not shared: a lesson published later would stay hidden until the cache expires.
function isWorthSharing(value) {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  return typeof value !== 'object' || Object.keys(value).length > 0;
}
