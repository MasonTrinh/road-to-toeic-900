// The learner's progress docs under `progress/{uid}/{collection}/{id}`. This file only reads and writes them.
// How a sync walks the collections, where a page stops and what the cursor is, is decided by the services
// (services/progress). A sync mark is a doc's `syncedAt` as "seconds.nanos" text, which keeps the Timestamp's precision.

import { FieldPath, Timestamp } from 'firebase-admin/firestore';
import { BATCH } from '../rules/progress.rules.js';
import { progressCollection, withSyncStamp } from './firestore.js';

export function progressRepository(db) {
  const collection = (uid, name) => progressCollection(db, uid, name);

  return {
    /**
     * The docs of one collection written after the mark `since` (all when null), as `{ id, data, syncedAt }`
     * (`data` without `syncedAt`; `syncedAt` is a mark, or null for a doc that never had one).
     * Without `limit` the order is unspecified. With `limit` the docs come in (syncedAt, doc id) order, at most
     * `limit` of them, starting after the doc `after` ({ syncedAt, docId }) when given; a doc without
     * `syncedAt` cannot be ordered, so it is not in a limited read.
     */
    async readChanges(uid, name, { since = null, after = null, limit = null } = {}) {
      let query = collection(uid, name);
      if (since && !after) query = query.where('syncedAt', '>', decode(since));
      if (limit) {
        query = query.orderBy('syncedAt').orderBy(FieldPath.documentId());
        if (after) query = query.startAfter(decode(after.syncedAt), after.docId);
        query = query.limit(limit);
      }
      const found = await query.get();
      return found.docs.map((d) => {
        const { syncedAt, ...data } = d.data();
        return { id: d.id, data, syncedAt: syncedAt ? encode(syncedAt) : null };
      });
    },

    /** Writes `[{ collection, id, data }]` merged into the docs, with server time in `syncedAt`. */
    async write(uid, writes) {
      for (let i = 0; i < writes.length; i += BATCH) {
        const batch = db().batch();
        for (const { collection: name, id, data } of writes.slice(i, i + BATCH)) {
          batch.set(collection(uid, name).doc(id), withSyncStamp(data), { merge: true });
        }
        await batch.commit();
      }
    },

    /** The ids of the docs in `name` whose `field` equals `value`. Reads the ids only, not the docs' content. */
    async idsWhere(uid, name, field, value) {
      const found = await collection(uid, name).where(field, '==', value).select().get();
      return found.docs.map((d) => d.id);
    },

    /** How many docs in `name` have `field` equal to `value`. Counted by Firestore, no docs are read. */
    async countWhere(uid, name, field, value) {
      const found = await collection(uid, name).where(field, '==', value).count().get();
      return found.data().count;
    },
  };
}

const encode = (ts) => `${ts.seconds}.${String(ts.nanoseconds).padStart(9, '0')}`;
const decode = (mark) => {
  const [seconds, nanos] = mark.split('.');
  return new Timestamp(Number(seconds), Number(nanos));
};
