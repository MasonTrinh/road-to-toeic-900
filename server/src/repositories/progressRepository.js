// The learner's progress docs under `progress/{uid}/{collection}/{id}`. This file only reads and writes them.
// How a sync walks the collections, where a page stops and what the cursor is, is decided by the services
// (services/progress). A sync mark is a doc's `syncedAt` as "seconds.nanoseconds" text, which keeps the Timestamp's
// precision (rules/progressRules.js).

import { FieldPath, Timestamp } from 'firebase-admin/firestore';
import {
  FIRESTORE_BATCH_WRITE_LIMIT,
  syncMarkFromTimestampParts,
  timestampPartsFromSyncMark,
} from '../rules/progressRules.js';
import { chunksOf } from '../utils/chunksOf.js';
import { learnerProgressCollection, withServerSyncTimestamp } from './firestore.js';

/**
 * Reads and writes the learner's progress docs under `progress/{uid}/{collection}/{id}`.
 * @param {() => import('firebase-admin/firestore').Firestore} firestoreDatabase - gives the database; called on each read
 * @returns {object} the progress reads and writes below
 */
export function progressRepository(firestoreDatabase) {
  return {
    /**
     * The docs of one collection written after the sync mark `since` (all when null). Without `limit` the order
     * is unspecified. With `limit` the docs come in (syncedAt, doc id) order, at most `limit`, starting after the
     * doc `after`; a doc without `syncedAt` cannot be ordered, so it is not in a limited read.
     * @param {string} learnerId - the learner's Firebase uid
     * @param {string} collectionName - one of COLLECTIONS
     * @param {{ since?: string | null, after?: { syncedAt: string, docId: string } | null, limit?: number | null }} [range]
     * @returns {Promise<{ id: string, data: object, syncedAt: string | null }[]>} `data` without `syncedAt`;
     *   `syncedAt` as a sync mark, or null for a doc that never had one
     */
    async readDocumentsChangedSince(learnerId, collectionName, { since = null, after = null, limit = null } = {}) {
      let query = learnerProgressCollection(firestoreDatabase, learnerId, collectionName);
      if (since && !after) query = query.where('syncedAt', '>', timestampFromSyncMark(since));
      if (limit) {
        query = query.orderBy('syncedAt').orderBy(FieldPath.documentId());
        if (after) query = query.startAfter(timestampFromSyncMark(after.syncedAt), after.docId);
        query = query.limit(limit);
      }
      const changedDocuments = await query.get();
      return changedDocuments.docs.map((snapshot) => {
        const { syncedAt, ...data } = snapshot.data();
        return { id: snapshot.id, data, syncedAt: syncedAt ? syncMarkFromTimestamp(syncedAt) : null };
      });
    },

    /**
     * Merges each write into its doc, with server time in `syncedAt`, in Firestore batches.
     * @param {string} learnerId - the learner's Firebase uid
     * @param {{ collection: string, id: string, data: object }[]} writes - the docs to write
     * @returns {Promise<void>}
     */
    async mergeDocuments(learnerId, writes) {
      for (const writesOfOneBatch of chunksOf(writes, FIRESTORE_BATCH_WRITE_LIMIT)) {
        const batch = firestoreDatabase().batch();
        for (const { collection: collectionName, id, data } of writesOfOneBatch) {
          const documentReference = learnerProgressCollection(firestoreDatabase, learnerId, collectionName).doc(id);
          batch.set(documentReference, withServerSyncTimestamp(data), { merge: true });
        }
        await batch.commit();
      }
    },

    /**
     * The ids of the docs whose `field` equals `value`. Reads the ids only, not the content.
     * @param {string} learnerId - the learner's Firebase uid
     * @param {string} collectionName - e.g. 'vocabulary'
     * @param {string} field - e.g. 'status'
     * @param {unknown} value - e.g. 'known'
     * @returns {Promise<string[]>} the doc ids
     */
    async listDocumentIdsWhereFieldEquals(learnerId, collectionName, field, value) {
      const matchingDocuments = await learnerProgressCollection(firestoreDatabase, learnerId, collectionName)
        .where(field, '==', value)
        .select()
        .get();
      return matchingDocuments.docs.map((snapshot) => snapshot.id);
    },

    /**
     * How many docs have `field` equal to `value`. Counted by Firestore, no docs are read.
     * @param {string} learnerId - the learner's Firebase uid
     * @param {string} collectionName - e.g. 'answers'
     * @param {string} field - e.g. 'correct'
     * @param {unknown} value - e.g. true
     * @returns {Promise<number>} the count
     */
    async countDocumentsWhereFieldEquals(learnerId, collectionName, field, value) {
      const countSnapshot = await learnerProgressCollection(firestoreDatabase, learnerId, collectionName)
        .where(field, '==', value)
        .count()
        .get();
      return countSnapshot.data().count;
    },
  };
}

/**
 * A stored Timestamp as sync mark text, which keeps its nanosecond precision.
 * @param {import('firebase-admin/firestore').Timestamp} timestamp - a stored `syncedAt`
 * @returns {string} "seconds.nanoseconds"
 */
function syncMarkFromTimestamp(timestamp) {
  return syncMarkFromTimestampParts(timestamp.seconds, timestamp.nanoseconds);
}

/**
 * A sync mark back to a Timestamp, to query by.
 * @param {string} syncMark - "seconds.nanoseconds"
 * @returns {import('firebase-admin/firestore').Timestamp}
 */
function timestampFromSyncMark(syncMark) {
  const { seconds, nanoseconds } = timestampPartsFromSyncMark(syncMark);
  return new Timestamp(seconds, nanoseconds);
}
