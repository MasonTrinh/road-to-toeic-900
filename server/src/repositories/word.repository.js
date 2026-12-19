// Saved words in `progress/{uid}/words/{id}`. Written the way the app's own sync writes them: each write
// also stamps `syncedAt` with Firestore's server time (other devices pull by it). Whether a word counts as
// "saved", and what a removal looks like, is decided by the services (see rules/word.rules.js).

import { dataOrNull, progressCollection, withSyncStamp } from './firestore.js';

export function wordRepository(db) {
  const ref = (uid, id) => progressCollection(db, uid, 'words').doc(id);

  return {
    /** The stored document, or null when there is none. */
    async get(uid, id) {
      return dataOrNull(await ref(uid, id).get());
    },

    /** Writes the whole document. */
    async set(uid, id, data) {
      await ref(uid, id).set(withSyncStamp(data));
    },

    /** Changes only these fields of an existing document. */
    async update(uid, id, fields) {
      await ref(uid, id).update(withSyncStamp(fields));
    },
  };
}
