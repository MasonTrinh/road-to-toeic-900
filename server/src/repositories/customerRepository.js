// `customer/{uid}`: the public ranking profile (name, photo, score, updatedAt) and preferences
// (lastPhase, locale, palette, dayPercent) in one document. This file only reads and writes it; which fields
// mean what, and what "delete" means for a field, is decided by the services and rules.

import { FieldValue } from 'firebase-admin/firestore';
import { documentWithId } from './firestore.js';

export function customerRepository(firestoreDatabase) {
  const customerCollection = () => firestoreDatabase().collection('customer');

  return {
    /** `{ uid, ...fields }` (`uid` = the document id), or null when the customer has no document yet. */
    async readCustomerDocument(learnerId) {
      const found = await customerCollection().doc(learnerId).get();
      return found.exists ? documentWithId(found, 'uid') : null;
    },

    /**
     * Customers sorted by one field, as `{ uid, ...fields }`. Docs without the field are left out by Firestore.
     * Which field, which direction and how many are the caller's decision.
     */
    async listCustomerDocumentsSortedBy({ orderBy, direction = 'desc', limit }) {
      const found = await customerCollection().orderBy(orderBy, direction).limit(limit).get();
      return found.docs.map((snapshot) => documentWithId(snapshot, 'uid'));
    },

    /**
     * Writes `set` and deletes the fields named in `remove`; every other field stays. Creates the document if it
     * is missing. A map inside `set` (dayPercent) is merged key by key: that is how Firestore merges maps.
     */
    async mergeCustomerFields(learnerId, { set = {}, remove = [] }) {
      const fieldDeletions = Object.fromEntries(remove.map((field) => [field, FieldValue.delete()]));
      await customerCollection()
        .doc(learnerId)
        .set({ ...set, ...fieldDeletions }, { merge: true });
    },
  };
}
