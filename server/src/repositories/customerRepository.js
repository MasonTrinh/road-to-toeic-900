// `customer/{uid}`: the public ranking profile (name, photo, score, updatedAt) and preferences
// (lastPhase, locale, palette, dayPercent) in one document. This file only reads and writes it; which fields
// mean what, and what "delete" means for a field, is decided by the services and rules.

import { FieldValue } from 'firebase-admin/firestore';
import { withId } from './firestore.js';

export function customerRepository(db) {
  const customers = () => db().collection('customer');

  return {
    /** `{ uid, ...fields }`, or null when the customer has no document yet. */
    async get(uid) {
      const found = await customers().doc(uid).get();
      return found.exists ? withId(found, 'uid') : null;
    },

    /**
     * Customers sorted by one field, as `{ uid, ...fields }`. Docs without the field are left out by Firestore.
     * Which field, which direction and how many are the caller's decision.
     */
    async list({ orderBy, direction = 'desc', limit }) {
      const found = await customers().orderBy(orderBy, direction).limit(limit).get();
      return found.docs.map((d) => withId(d, 'uid'));
    },

    /**
     * Writes `set` and deletes the fields named in `remove`; every other field stays. Creates the document if it
     * is missing. A map inside `set` (dayPercent) is merged key by key: that is how Firestore merges maps.
     */
    async save(uid, { set = {}, remove = [] }) {
      const deletes = Object.fromEntries(remove.map((field) => [field, FieldValue.delete()]));
      await customers()
        .doc(uid)
        .set({ ...set, ...deletes }, { merge: true });
    },
  };
}
