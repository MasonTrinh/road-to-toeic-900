// Firestore pieces several repositories need: a document as a plain value, the progress path, the sync stamp.

import { FieldValue } from 'firebase-admin/firestore';

/** The document's fields, or null when it does not exist. */
export const dataOrNull = (snapshot) => (snapshot.exists ? snapshot.data() : null);

/** The document's fields with its id under `idField`. */
export const withId = (snapshot, idField = 'id') => ({ [idField]: snapshot.id, ...snapshot.data() });

/** `progress/{uid}/{name}`: one collection of a learner's progress (saved words are `words`). */
export const progressCollection = (db, uid, name) => db().collection('progress').doc(uid).collection(name);

/** `data` with Firestore's server time in `syncedAt`, as every progress write has it (other devices pull by it). */
export const withSyncStamp = (data) => ({ ...data, syncedAt: FieldValue.serverTimestamp() });
