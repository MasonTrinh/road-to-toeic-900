// Lesson and test content (written by scripts/push-content.mjs and push-exam.mjs, never by the API).
// Every learner reads the same docs, so each read goes through readThroughCache.js (memory, then the shared cache).

import { FieldPath } from 'firebase-admin/firestore';
import { CONTENT_MAX_AGE_SECONDS } from '../rules/contentRules.js';
import { FIRESTORE_COLLECTION, documentDataOrNull, documentWithId } from './firestore.js';
import { createReadThroughCache } from './readThroughCache.js';
import { NO_SHARED_CACHE } from '../utils/noSharedCache.js';

const MILLISECONDS_PER_SECOND = 1000;

/**
 * Reads lesson and test content. Every read goes through the read-through cache (memory, then shared cache).
 * @param {() => import('firebase-admin/firestore').Firestore} firestoreDatabase - gives the database; called on each read
 * @param {object} [options]
 * @param {number} [options.maxAgeMs] - how long memory keeps a value (CONTENT_MAX_AGE_SECONDS by default)
 * @param {() => number} [options.now] - the time in ms
 * @param {{ get: Function, set: Function }} [options.cache] - the shared cache (integrations/redis.js)
 * @returns {object} the content reads below
 */
export function contentRepository(
  firestoreDatabase,
  {
    maxAgeMs = CONTENT_MAX_AGE_SECONDS * MILLISECONDS_PER_SECOND,
    now = Date.now,
    cache: sharedCache = NO_SHARED_CACHE,
  } = {},
) {
  const readThroughCache = createReadThroughCache({ maxAgeMs, now, sharedCache });
  /**
   * One content collection, by its stored name.
   * @param {string} collectionName - a FIRESTORE_COLLECTION value
   * @returns {import('firebase-admin/firestore').CollectionReference} that collection
   */
  const collection = (collectionName) => firestoreDatabase().collection(collectionName);

  return {
    /**
     * Every `days/{slug}` document: lesson metadata and counts, no content.
     * @returns {Promise<object[]>} the documents' fields
     */
    async listDayDocuments() {
      return readThroughCache('days', async () =>
        (await collection(FIRESTORE_COLLECTION.days).get()).docs.map((snapshot) => snapshot.data()),
      );
    },

    /**
     * The document `bundles/{daySlug}` as stored, including its build provenance (`builtAt`, `sourceHash`).
     * @param {string} daySlug - e.g. "day-3"
     * @returns {Promise<object | null>} the bundle, or null if missing
     */
    async readBundleDocument(daySlug) {
      return readThroughCache(`day/${daySlug}`, async () =>
        documentDataOrNull(await collection(FIRESTORE_COLLECTION.bundles).doc(daySlug).get()),
      );
    },

    /**
     * A lesson from before bundles existed: `days/{daySlug}` and its `collections/*` documents.
     * @param {string} daySlug - e.g. "day-3"
     * @returns {Promise<object | null>} `{ day, <collection>: data, … }`, or null if missing
     */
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

    /**
     * Every `exam/{form}` document.
     * @returns {Promise<object[]>} the papers' fields
     */
    async listExamDocuments() {
      return readThroughCache('exams', async () =>
        (await collection(FIRESTORE_COLLECTION.exams).get()).docs.map((snapshot) => snapshot.data()),
      );
    },

    /**
     * A smaller value made from every `exam/{form}` document. Only the made value is cached, never the documents:
     * together they are over 5 MB, too large for the shared cache.
     * @param {string} cacheKey - where the made value is cached, e.g. "exam-summaries"
     * @param {(papers: object[]) => unknown} makeFromPapers - gets the papers' fields; runs on a cache miss only
     * @returns {Promise<unknown>} the made value
     */
    async readValueMadeFromExamDocuments(cacheKey, makeFromPapers) {
      return readThroughCache(cacheKey, async () => {
        const { docs } = await collection(FIRESTORE_COLLECTION.exams).get();
        return makeFromPapers(docs.map((snapshot) => snapshot.data()));
      });
    },

    /**
     * The form id of every `exam/{form}` document, without its content.
     * @returns {Promise<string[]>} e.g. ["2023-test-1", "ets-full-1"]
     */
    async listExamForms() {
      return readThroughCache('exam-forms', async () =>
        (await collection(FIRESTORE_COLLECTION.exams).select().get()).docs.map((snapshot) => snapshot.id),
      );
    },

    /**
     * The document `exam/{examForm}`.
     * @param {string} examForm - e.g. "ets-1"
     * @returns {Promise<object | null>} the paper, or null if missing
     */
    async readExamDocument(examForm) {
      return readThroughCache(`exam/${examForm}`, async () =>
        documentDataOrNull(await collection(FIRESTORE_COLLECTION.exams).doc(examForm).get()),
      );
    },

    /**
     * Up to `limit` words of the `vocabulary` collection in id order, starting after the word `afterWordId`.
     * @param {number} limit - how many words
     * @param {string} [afterWordId] - the id to start after; from the first word when missing
     * @returns {Promise<object[]>} `{ id, ...fields }` per word
     */
    async listVocabularyDocumentsAfterId(limit, afterWordId) {
      return readThroughCache(`vocabulary/after/${limit}/${afterWordId || ''}`, async () => {
        let query = collection(FIRESTORE_COLLECTION.vocabulary).orderBy(FieldPath.documentId()).limit(limit);
        if (afterWordId) query = query.startAfter(afterWordId);
        return (await query.get()).docs.map((snapshot) => documentWithId(snapshot));
      });
    },

    /**
     * The words with these ids (those that exist), in the order asked.
     * @param {string[]} vocabularyIds - word ids, e.g. ["d1-v01"]
     * @returns {Promise<object[]>} `{ id, ...fields }` per existing word
     */
    async readVocabularyDocumentsByIds(vocabularyIds) {
      return readThroughCache(`vocabulary/ids/${vocabularyIds.join(',')}`, async () => {
        const references = vocabularyIds.map((vocabularyId) =>
          collection(FIRESTORE_COLLECTION.vocabulary).doc(vocabularyId),
        );
        const snapshots = await firestoreDatabase().getAll(...references);
        return snapshots.filter((snapshot) => snapshot.exists).map((snapshot) => documentWithId(snapshot));
      });
    },

    /**
     * The lesson word whose `word` field is one of `spellings`.
     * @param {string[]} spellings - the spellings to try (at most 30, Firestore's `in` limit)
     * @returns {Promise<object | null>} `{ id, ...fields }`, or null if no lesson has it
     */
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
