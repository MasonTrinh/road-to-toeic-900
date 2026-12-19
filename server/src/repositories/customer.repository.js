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

    /**
     * Customers sorted by one field, as `{ uid, ...fields }`. It only runs the query it is given: which field,
     * which direction and how many are the caller's decision. Docs without the field are left out by Firestore.
     */
    async list({ orderBy, direction = 'desc', limit }) {
      const found = await db().collection('customer').orderBy(orderBy, direction).limit(limit).get();
      return found.docs.map((d) => ({ uid: d.id, ...d.data() }));
    },
  };
}
