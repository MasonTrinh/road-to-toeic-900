// Lesson and test content (written by scripts/push-content.mjs and push-exam.mjs, never by the API).
// Every learner reads the same docs, so each read goes through readThroughCache.js (memory, then the shared cache).

import { FieldPath } from 'firebase-admin/firestore';
import { CONTENT_MAX_AGE_SECONDS } from '../rules/contentRules.js';
import { FIRESTORE_COLLECTION, documentDataOrNull, documentWithId } from './firestore.js';
import { createReadThroughCache } from './readThroughCache.js';
import { NO_SHARED_CACHE } from '../utils/noSharedCache.js';

const MILLISECONDS_PER_SECOND = 1000;

/** `cache` is the shared cache (integrations/redis.js); without it reads go from memory straight to Firestore. */
export function contentRepository(
  firestoreDatabase,
  {
    maxAgeMs = CONTENT_MAX_AGE_SECONDS * MILLISECONDS_PER_SECOND,
    now = Date.now,
    cache: sharedCache = NO_SHARED_CACHE,
  } = {},
) {
  const readThroughCache = createReadThroughCache({ maxAgeMs, now, sharedCache });
  const collection = (collectionName) => firestoreDatabase().collection(collectionName);

  return {
    async listDayDocuments() {
      return readThroughCache('days', async () =>
        (await collection(FIRESTORE_COLLECTION.days).get()).docs.map((snapshot) => snapshot.data()),
      );
    },

    /** The document `bundles/{daySlug}` as stored (including its build provenance); null if missing. */
    async readBundleDocument(daySlug) {
      return readThroughCache(`day/${daySlug}`, async () =>
        documentDataOrNull(await collection(FIRESTORE_COLLECTION.bundles).doc(daySlug).get()),
      );
    },

    /** A lesson from before bundles existed: `{ day, <collection>: data, … }` from `days/{daySlug}` + its `collections/*`; null if missing. */
    async readLegacyDayDocuments(daySlug) {
      return readThroughCache(`day/${daySlug}/legacy`, async () => {
        const dayReference = collection(FIRESTORE_COLLECTION.days).doc(daySlug);
        const day = documentDataOrNull(await dayReference.get());
        if (!day) return null;
        const legacyDayFiles = { day };
        const dayFileSnapshots = await dayReference.collection(FIRESTORE_COLLECTION.legacyDayFiles).get();
        dayFileSnapshots.forEach((snapshot) => {
          legacyDayFiles[snapshot.id] = snapshot.data();
        });
        return legacyDayFiles;
      });
    },

    async listExamDocuments() {
      return readThroughCache('exams', async () =>
        (await collection(FIRESTORE_COLLECTION.exams).get()).docs.map((snapshot) => snapshot.data()),
      );
    },

    async readExamDocument(examForm) {
      return readThroughCache(`exam/${examForm}`, async () =>
        documentDataOrNull(await collection(FIRESTORE_COLLECTION.exams).doc(examForm).get()),
      );
    },

    /** Up to `limit` words of the `vocabulary` collection in id order, starting after the word `afterWordId`. */
    async listVocabularyDocumentsAfterId(limit, afterWordId) {
      return readThroughCache(`vocabulary/after/${limit}/${afterWordId || ''}`, async () => {
        let query = collection(FIRESTORE_COLLECTION.vocabulary).orderBy(FieldPath.documentId()).limit(limit);
        if (afterWordId) query = query.startAfter(afterWordId);
        return (await query.get()).docs.map((snapshot) => documentWithId(snapshot));
      });
    },

    /** The words with these ids (those that exist), in the order asked. */
    async readVocabularyDocumentsByIds(vocabularyIds) {
      return readThroughCache(`vocabulary/ids/${vocabularyIds.join(',')}`, async () => {
        const references = vocabularyIds.map((vocabularyId) =>
          collection(FIRESTORE_COLLECTION.vocabulary).doc(vocabularyId),
        );
        const snapshots = await firestoreDatabase().getAll(...references);
        return snapshots.filter((snapshot) => snapshot.exists).map((snapshot) => documentWithId(snapshot));
      });
    },

    /** The word whose text is one of `spellings` (lookup in lessons); null if no lesson has it. */
    async findVocabularyDocumentByWordText(spellings) {
      return readThroughCache(`vocabulary/text/${spellings.join('|')}`, async () => {
        const matchingWords = await collection(FIRESTORE_COLLECTION.vocabulary)
          .where('word', 'in', spellings)
          .limit(1)
          .get();
        return matchingWords.empty ? null : documentWithId(matchingWords.docs[0]);
      });
    },
  };
}
