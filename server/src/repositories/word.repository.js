// Saved words in `progress/{uid}/words/{id}`. Written the way the app's own sync writes them:
// `updatedAt` = server clock as ISO text, `syncedAt` = Firestore server time (other devices pull by it).

import { FieldValue } from 'firebase-admin/firestore';

export function wordRepository(db) {
  const ref = (uid, id) => db().collection('progress').doc(uid).collection('words').doc(id);

  return {
    /** True when the word is saved (a `deleted` tombstone does not count). */
    async isSaved(uid, id) {
      const found = await ref(uid, id).get();
      return found.exists && found.data().deleted !== true;
    },

    async save(uid, id, savedWord) {
      await ref(uid, id).set({ ...savedWord, syncedAt: FieldValue.serverTimestamp() });
    },

    /** Tombstone (`deleted: true`). False when there is no such doc. */
    async markDeleted(uid, id, now) {
      const doc = ref(uid, id);
      if (!(await doc.get()).exists) return false;
      await doc.update({ deleted: true, updatedAt: now, syncedAt: FieldValue.serverTimestamp() });
      return true;
    },
  };
}
