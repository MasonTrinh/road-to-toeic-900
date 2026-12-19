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

export function progressRepository(firestoreDatabase) {
  return {
    /**
     * The docs of one collection written after the sync mark `since` (all when null), as `{ id, data, syncedAt }`
     * (`data` without `syncedAt`; `syncedAt` is a sync mark, or null for a doc that never had one).
     * Without `limit` the order is unspecified. With `limit` the docs come in (syncedAt, doc id) order, at most
     * `limit` of them, starting after the doc `after` ({ syncedAt, docId }) when given; a doc without
     * `syncedAt` cannot be ordered, so it is not in a limited read.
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

    /** Writes `[{ collection, id, data }]` merged into the docs, with server time in `syncedAt`. */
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

    /** The ids of the docs in `collectionName` whose `field` equals `value`. Reads the ids only, not the content. */
    async listDocumentIdsWhereFieldEquals(learnerId, collectionName, field, value) {
      const matchingDocuments = await learnerProgressCollection(firestoreDatabase, learnerId, collectionName)
        .where(field, '==', value)
        .select()
        .get();
      return matchingDocuments.docs.map((snapshot) => snapshot.id);
    },

    /** How many docs in `collectionName` have `field` equal to `value`. Counted by Firestore, no docs are read. */
    async countDocumentsWhereFieldEquals(learnerId, collectionName, field, value) {
      const countSnapshot = await learnerProgressCollection(firestoreDatabase, learnerId, collectionName)
        .where(field, '==', value)
        .count()
        .get();
      return countSnapshot.data().count;
    },
  };
}

function syncMarkFromTimestamp(timestamp) {
  return syncMarkFromTimestampParts(timestamp.seconds, timestamp.nanoseconds);
}

function timestampFromSyncMark(syncMark) {
  const { seconds, nanoseconds } = timestampPartsFromSyncMark(syncMark);
  return new Timestamp(seconds, nanoseconds);
}
