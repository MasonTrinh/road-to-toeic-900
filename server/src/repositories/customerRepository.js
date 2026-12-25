// `customer/{uid}`: the public ranking profile (name, photo, score, updatedAt) and preferences
// (lastPhase, palette, design, dayPercent) in one document. This file only reads and writes it; which fields
// mean what, and what "delete" means for a field, is decided by the services and rules.

import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { FIRESTORE_COLLECTION, documentWithId } from './firestore.js';

/**
 * Reads and writes `customer/{uid}` documents.
 * @param {() => import('firebase-admin/firestore').Firestore} firestoreDatabase - gives the database; called on each read
 * @returns {object} the customer reads and writes below
 */
export function customerRepository(firestoreDatabase) {
  /**
   * The `customer` collection.
   * @returns {import('firebase-admin/firestore').CollectionReference}
   */
  const customerCollection = () => firestoreDatabase().collection(FIRESTORE_COLLECTION.customers);

  return {
    /**
     * One customer's document.
     * @param {string} learnerId - the learner's Firebase uid
     * @returns {Promise<object | null>} `{ uid, ...fields }` (`uid` = the document id), or null when there is none yet
     */
    async readCustomerDocument(learnerId) {
      const customerSnapshot = await customerCollection().doc(learnerId).get();
      return customerSnapshot.exists ? documentWithId(customerSnapshot, 'uid') : null;
    },

    /**
     * Customers sorted by one field. Docs without the field are left out by Firestore. Which field, which
     * direction and how many are the caller's decision.
     * @param {{ orderBy: string, direction?: 'asc' | 'desc', limit: number }} query - the sort and the count
     * @returns {Promise<object[]>} `{ uid, ...fields }` per customer
     */
    async listCustomerDocumentsSortedBy({ orderBy, direction = 'desc', limit }) {
      const sortedCustomers = await customerCollection().orderBy(orderBy, direction).limit(limit).get();
      return sortedCustomers.docs.map((snapshot) => documentWithId(snapshot, 'uid'));
    },

    /**
     * How many customers come before one customer in listCustomerDocumentsSortedBy. Equal values are ordered by
     * document id in the same direction, as Firestore does for the list. Counted by Firestore, no docs are read.
     * @param {{ orderBy: string, direction?: 'asc' | 'desc', value: unknown, learnerId: string }} position - the sort,
     *   and the customer's own value and id
     * @returns {Promise<number>} the count, 0 for the first customer
     */
    async countCustomerDocumentsSortedBefore({ orderBy, direction = 'desc', value, learnerId }) {
      const countSnapshot = await customerCollection()
        .orderBy(orderBy, direction)
        .orderBy(FieldPath.documentId(), direction)
        .endBefore(value, learnerId)
        .count()
        .get();
      return countSnapshot.data().count;
    },

    /**
     * Writes `set` and deletes the fields named in `remove`; every other field stays. Creates the document if it
     * is missing. A map inside `set` (dayPercent) is merged key by key: that is how Firestore merges maps.
     * @param {string} learnerId - the learner's Firebase uid
     * @param {{ set?: object, remove?: string[] }} change - fields to write and field names to delete
     * @returns {Promise<void>}
     */
    async mergeCustomerFields(learnerId, { set = {}, remove = [] }) {
      const fieldDeletions = Object.fromEntries(remove.map((field) => [field, FieldValue.delete()]));
      await customerCollection()
        .doc(learnerId)
        .set({ ...set, ...fieldDeletions }, { merge: true });
    },
  };
}
