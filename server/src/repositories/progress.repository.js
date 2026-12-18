// The learner's progress docs under `progress/{uid}/{collection}/{id}`.
// A sync mark is a `syncedAt` as "seconds.nanos" text (keeps the Timestamp's precision); each collection has its own.

import { FieldPath, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { BATCH, COLLECTIONS } from '../rules/progress.rules.js';

export function progressRepository(db) {
  const collection = (uid, name) => db().collection('progress').doc(uid).collection(name);

  return {
    /** Every doc written after each collection's mark (all when null), and the newest mark as one old-format cursor. */
    async changesSince(uid, marks) {
      let newest = Object.values(marks).filter(Boolean).map(decode).reduce((a, b) => (a && !isLater(b, a) ? a : b), null);
      const rows = {};
      await Promise.all(COLLECTIONS.map(async (name) => {
        const col = collection(uid, name);
        const found = await (marks[name] ? col.where('syncedAt', '>', decode(marks[name])) : col).get();
        rows[name] = found.docs.map((d) => {
          const { syncedAt, ...data } = d.data();
          if (syncedAt && (!newest || isLater(syncedAt, newest))) newest = syncedAt;
          return { id: d.id, ...data };
        });
      }));
      return { rows, cursor: newest ? encode(newest) : null };
    },

    /**
     * One page of at most `limit` docs, walking the collections in COLLECTIONS order; each is read in
     * (syncedAt, doc id) order so a page may stop inside a group of docs written at the same time.
     * `after` = last doc of the previous page ({ collection, syncedAt, docId }) or null.
     * Returns the docs, `more`, `last` (the last doc returned) and each collection's newest mark so far.
     */
    async changesPage(uid, { marks, after, limit }) {
      const rows = Object.fromEntries(COLLECTIONS.map((name) => [name, []]));
      const newMarks = { ...marks };
      let last = null;
      let remaining = limit;
      for (const name of COLLECTIONS.slice(after ? COLLECTIONS.indexOf(after.collection) : 0)) {
        const resumed = after && after.collection === name;
        const col = collection(uid, name);
        const bounded = !resumed && marks[name] ? col.where('syncedAt', '>', decode(marks[name])) : col;
        const ordered = bounded.orderBy('syncedAt').orderBy(FieldPath.documentId());
        const found = await (resumed ? ordered.startAfter(decode(after.syncedAt), after.docId) : ordered).limit(remaining + 1).get();
        const taken = found.docs.slice(0, remaining);
        for (const d of taken) {
          const { syncedAt, ...data } = d.data();
          rows[name].push({ id: d.id, ...data });
          last = { collection: name, syncedAt: encode(syncedAt), docId: d.id };
          newMarks[name] = last.syncedAt;
        }
        remaining -= taken.length;
        if (found.docs.length > taken.length) return { rows, marks: newMarks, last, more: true };
      }
      return { rows, marks: newMarks, last, more: false };
    },

    /** Writes `[{ collection, id, data }]` merged into the docs, with server time in `syncedAt`. */
    async write(uid, writes) {
      for (let i = 0; i < writes.length; i += BATCH) {
        const batch = db().batch();
        for (const { collection: name, id, data } of writes.slice(i, i + BATCH)) {
          batch.set(collection(uid, name).doc(id), { ...data, syncedAt: FieldValue.serverTimestamp() }, { merge: true });
        }
        await batch.commit();
      }
    },

    /** What the score needs: ids of words marked known, and how many answers are correct. */
    async scoreInputs(uid) {
      const [known, correct] = await Promise.all([
        collection(uid, 'vocabulary').where('status', '==', 'known').select().get(),
        collection(uid, 'answers').where('correct', '==', true).count().get(),
      ]);
      return { knownIds: known.docs.map((d) => d.id), correctAnswers: correct.data().count };
    },
  };
}

const encode = (ts) => `${ts.seconds}.${String(ts.nanoseconds).padStart(9, '0')}`;
const isLater = (a, b) => a.seconds > b.seconds || (a.seconds === b.seconds && a.nanoseconds > b.nanoseconds);
const decode = (cursor) => {
  const [seconds, nanos] = cursor.split('.');
  return new Timestamp(Number(seconds), Number(nanos));
};
