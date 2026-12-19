// Firestore pieces several repositories need: a document as a plain value, the progress path, the sync stamp.

import { FieldValue } from 'firebase-admin/firestore';

/** The document's fields, or null when it does not exist. */
export function documentDataOrNull(snapshot) {
  return snapshot.exists ? snapshot.data() : null;
}

/** The document's fields with its id under `idField`. */
export function documentWithId(snapshot, idField = 'id') {
  return { [idField]: snapshot.id, ...snapshot.data() };
}

/** `progress/{uid}/{collectionName}`: one collection of a learner's progress (saved words are `words`). */
export function learnerProgressCollection(firestoreDatabase, learnerId, collectionName) {
  return firestoreDatabase().collection('progress').doc(learnerId).collection(collectionName);
}

/** `data` with Firestore's server time in `syncedAt`, as every progress write has it (other devices pull by it). */
export function withServerSyncTimestamp(data) {
  return { ...data, syncedAt: FieldValue.serverTimestamp() };
}
