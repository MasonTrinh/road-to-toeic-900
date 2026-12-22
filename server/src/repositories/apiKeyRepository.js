// API keys in `apiKeys/{uid}` = { keyHash, createdAt }. The key itself is never stored.
// Browsers have no access to this collection (firestore.rules); only the server reads it.

import { FIRESTORE_COLLECTION, documentDataOrNull } from './firestore.js';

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
     * The learner's key document.
     * @param {string} learnerId - the learner's Firebase uid
     * @returns {Promise<{ keyHash: string, createdAt: string } | null>} null when they have no key yet
     */
    async readKeyDocumentOfLearner(learnerId) {
      return documentDataOrNull(await apiKeyCollection().doc(learnerId).get());
    },

    /**
     * Replaces the learner's key hash. `createdAt` is given by the caller (the service owns the clock).
     * @param {string} learnerId - the learner's Firebase uid
     * @param {string} keyHash - the new key's hash
     * @param {string} createdAt - ISO-8601 time
     * @returns {Promise<void>}
     */
    async writeKeyHashOfLearner(learnerId, keyHash, createdAt) {
      await apiKeyCollection().doc(learnerId).set({ keyHash, createdAt });
    },

    /**
     * The learner a key hash belongs to.
     * @param {string} keyHash - the hash of the key the caller sent
     * @returns {Promise<string | null>} the learner's uid, or null when no learner has it
     */
    async findLearnerIdByKeyHash(keyHash) {
      const keyOwners = await apiKeyCollection().where('keyHash', '==', keyHash).limit(1).get();
      return keyOwners.empty ? null : keyOwners.docs[0].id;
    },
  };
}
