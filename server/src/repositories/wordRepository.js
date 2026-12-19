// Saved words in `progress/{uid}/words/{wordId}`. Written the way the app's own sync writes them: each write
// also stamps `syncedAt` with Firestore's server time (other devices pull by it). Whether a word counts as
// "saved", and what a removal looks like, is decided by the services (see rules/wordRules.js).

import {
  FIRESTORE_COLLECTION,
  documentDataOrNull,
  learnerProgressCollection,
  withServerSyncTimestamp,
} from './firestore.js';

/**
 * Reads and writes saved words in `progress/{uid}/words/{wordId}`, stamping `syncedAt` like the app's sync.
 * @param {() => import('firebase-admin/firestore').Firestore} firestoreDatabase - gives the database; called on each read
 * @returns {object} the saved-word reads and writes below
 */
export function wordRepository(firestoreDatabase) {
  /**
   * The document of one saved word.
   * @param {string} learnerId - the learner's Firebase uid
   * @param {string} wordId - e.g. "my-agenda"
   * @returns {import('firebase-admin/firestore').DocumentReference}
   */
  const savedWordDocumentReference = (learnerId, wordId) =>
    learnerProgressCollection(firestoreDatabase, learnerId, FIRESTORE_COLLECTION.savedWords).doc(wordId);

  return {
    /**
     * The stored document, tombstones included.
     * @param {string} learnerId - the learner's Firebase uid
     * @param {string} wordId - e.g. "my-agenda"
     * @returns {Promise<object | null>} the fields, or null when there is none
     */
    async readSavedWordDocument(learnerId, wordId) {
      return documentDataOrNull(await savedWordDocumentReference(learnerId, wordId).get());
    },

    /**
     * Replaces the whole document.
     * @param {string} learnerId - the learner's Firebase uid
     * @param {string} wordId - e.g. "my-agenda"
     * @param {object} data - the saved word (newSavedWordDocument)
     * @returns {Promise<void>}
     */
    async writeSavedWordDocument(learnerId, wordId, data) {
      await savedWordDocumentReference(learnerId, wordId).set(withServerSyncTimestamp(data));
    },

    /**
     * Changes only these fields of an existing document.
     * @param {string} learnerId - the learner's Firebase uid
     * @param {string} wordId - e.g. "my-agenda"
     * @param {object} fields - e.g. the removal tombstone
     * @returns {Promise<void>}
     */
    async updateSavedWordFields(learnerId, wordId, fields) {
      await savedWordDocumentReference(learnerId, wordId).update(withServerSyncTimestamp(fields));
    },
  };
}
