// API keys in `apiKeys/{uid}` = { key, createdAt }.
// Browsers have no access to this collection (firestore.rules); only the server reads it.

import { FIRESTORE_COLLECTION } from './firestore.js';

/**
 * Reads and writes API keys in `apiKeys/{uid}`.
 * @param {() => import('firebase-admin/firestore').Firestore} firestoreDatabase - gives the database; called on each read
 * @returns {object} the key reads and writes below
 */
export function apiKeyRepository(firestoreDatabase) {
  /**
   * The `apiKeys` collection.
   * @returns {import('firebase-admin/firestore').CollectionReference}
   */
  const apiKeyCollection = () => firestoreDatabase().collection(FIRESTORE_COLLECTION.apiKeys);

  return {
    /**
     * The learner's key.
     * @param {string} learnerId - the learner's Firebase uid
     * @returns {Promise<string | null>} the key, or null when they have none yet
     */
    async readKeyOfLearner(learnerId) {
      return (await apiKeyCollection().doc(learnerId).get()).data()?.key || null;
    },

    /**
     * Replaces the learner's key. `createdAt` is given by the caller (the service owns the clock).
     * @param {string} learnerId - the learner's Firebase uid
     * @param {string} key - the new key
     * @param {string} createdAt - ISO-8601 time
     * @returns {Promise<void>}
     */
    async writeKeyOfLearner(learnerId, key, createdAt) {
      await apiKeyCollection().doc(learnerId).set({ key, createdAt });
    },

    /**
     * The learner a key belongs to.
     * @param {string} key - a well-formed key
     * @returns {Promise<string | null>} the learner's uid, or null when no learner has it
     */
    async findLearnerIdByKey(key) {
      const keyOwners = await apiKeyCollection().where('key', '==', key).limit(1).get();
      return keyOwners.empty ? null : keyOwners.docs[0].id;
    },
  };
}
