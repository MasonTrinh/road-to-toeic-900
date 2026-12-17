// The learner's progress docs under `progress/{uid}/{collection}/{id}`.
// The sync cursor is the newest `syncedAt` seen, as "seconds.nanos" text (keeps the Timestamp's precision).

import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { BATCH, COLLECTIONS } from '../rules/progress.rules.js';

export function progressRepository(db) {
  const collection = (uid, name) => db().collection('progress').doc(uid).collection(name);

  return {
    /** Docs written after `cursor` (all when null), per collection, and the new cursor. */
    async changesSince(uid, cursor) {
      let newest = cursor ? decode(cursor) : null;
      const rows = {};
      await Promise.all(COLLECTIONS.map(async (name) => {
        const col = collection(uid, name);
        const found = await (cursor ? col.where('syncedAt', '>', decode(cursor)) : col).get();
        rows[name] = found.docs.map((d) => {
          const { syncedAt, ...data } = d.data();
          if (syncedAt && (!newest || syncedAt.toMillis() > newest.toMillis() || (syncedAt.seconds === newest.seconds && syncedAt.nanoseconds > newest.nanoseconds))) newest = syncedAt;
          return { id: d.id, ...data };
        });
      }));
      return { rows, cursor: newest ? encode(newest) : cursor };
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
const decode = (cursor) => {
  const [seconds, nanos] = cursor.split('.');
  return new Timestamp(Number(seconds), Number(nanos));
};
