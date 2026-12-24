// Firestore pieces several repositories need: the stored names, a document as a plain value, the progress path,
// the sync stamp.

import { FieldValue } from 'firebase-admin/firestore';

/** Collection names as stored in Firestore (docs/data-model.md). `exam` and `customer` are singular there. */
export const FIRESTORE_COLLECTION = {
  days: 'days',
  legacyDayFiles: 'collections', // `days/{daySlug}/collections/*`, lessons from before bundles
  bundles: 'bundles',
  exams: 'exam',
  vocabulary: 'vocabulary',
  customers: 'customer',
  apiKeys: 'apiKeys',
  chats: 'chat', // help-chat conversations, server only
  rooms: 'rooms', // shared results and their players, server only
  progress: 'progress',
  savedWords: 'words', // a progress collection: `progress/{uid}/words`
};
export const THEME_DOCUMENT_PATH = 'meta/theme';

/**
 * A read document as a plain value.
 * @param {import('firebase-admin/firestore').DocumentSnapshot} snapshot - a document read
 * @returns {object | null} its fields, or null when it does not exist
 */
export function documentDataOrNull(snapshot) {
  return snapshot.exists ? snapshot.data() : null;
}

/**
 * A document's fields with its id added under `idField`.
 * @param {import('firebase-admin/firestore').DocumentSnapshot} snapshot - an existing document
 * @param {string} [idField] - the name of the id field: 'id' by default, 'uid' for customers
 * @returns {object} `{ [idField]: id, ...fields }`
 */
export function documentWithId(snapshot, idField = 'id') {
  return { [idField]: snapshot.id, ...snapshot.data() };
}

/**
 * `progress/{uid}/{collectionName}`: one collection of a learner's progress (saved words are `words`).
 * @param {() => import('firebase-admin/firestore').Firestore} firestoreDatabase - gives the database; called on each read
 * @param {string} learnerId - the learner's Firebase uid
 * @param {string} collectionName - e.g. 'vocabulary', 'answers', 'words'
 * @returns {import('firebase-admin/firestore').CollectionReference} the collection
 */
export function learnerProgressCollection(firestoreDatabase, learnerId, collectionName) {
  return firestoreDatabase().collection(FIRESTORE_COLLECTION.progress).doc(learnerId).collection(collectionName);
}

/**
 * `data` with Firestore's server time in `syncedAt`, as every progress write has it (other devices pull by it).
 * @param {object} data - the fields to write
 * @returns {object} a copy with `syncedAt` set to the server timestamp
 */
export function withServerSyncTimestamp(data) {
  return { ...data, syncedAt: FieldValue.serverTimestamp() };
}
