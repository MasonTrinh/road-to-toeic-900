// `customer/{uid}`: the public ranking profile (name, photo, score, updatedAt) and preferences
// (lastPhase, locale, palette, dayPercent) in one doc, so every write merges (`dayPercent` merges key by key).

import { FieldValue } from 'firebase-admin/firestore';

export function customerRepository(db) {
  const ref = (uid) => db().collection('customer').doc(uid);

  return {
    async get(uid) {
      const found = await ref(uid).get();
      return found.exists ? found.data() : null;
    },

    async merge(uid, patch) {
      const data = Object.fromEntries(Object.entries(patch).map(([key, value]) => [key, value === null ? FieldValue.delete() : value]));
      await ref(uid).set(data, { merge: true });
    },

    /** Highest score first. Docs without `score` (preferences only) are left out by the query. */
    async topScores(max) {
      const found = await db().collection('customer').orderBy('score', 'desc').limit(max).get();
      return found.docs.map((d) => ({ uid: d.id, name: d.data().name, photo: d.data().photo, score: d.data().score }));
    },
  };
}
