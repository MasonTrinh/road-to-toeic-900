// Saved words in `progress/{uid}/words/{wordId}`. Written the way the app's own sync writes them: each write
// also stamps `syncedAt` with Firestore's server time (other devices pull by it). Whether a word counts as
// "saved", and what a removal looks like, is decided by the services (see rules/wordRules.js).

import {
  FIRESTORE_COLLECTION,
  documentDataOrNull,
  learnerProgressCollection,
  withServerSyncTimestamp,
} from './firestore.js';

export function wordRepository(firestoreDatabase) {
  const savedWordDocumentReference = (learnerId, wordId) =>
    learnerProgressCollection(firestoreDatabase, learnerId, FIRESTORE_COLLECTION.savedWords).doc(wordId);

  return {
    /** The stored document, or null when there is none. */
    async readSavedWordDocument(learnerId, wordId) {
      return documentDataOrNull(await savedWordDocumentReference(learnerId, wordId).get());
    },

    /** Replaces the whole document. */
    async writeSavedWordDocument(learnerId, wordId, data) {
      await savedWordDocumentReference(learnerId, wordId).set(withServerSyncTimestamp(data));
    },

    /** Changes only these fields of an existing document. */
    async updateSavedWordFields(learnerId, wordId, fields) {
      await savedWordDocumentReference(learnerId, wordId).update(withServerSyncTimestamp(fields));
    },
  };
}
