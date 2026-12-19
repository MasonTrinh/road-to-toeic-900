// Personal keys in `extensionKeys/{uid}` = { key, createdAt }.
// Browsers have no access to this collection (firestore.rules); only the server reads it.

import { FIRESTORE_COLLECTION } from './firestore.js';

export function keyRepository(firestoreDatabase) {
  const extensionKeyCollection = () => firestoreDatabase().collection(FIRESTORE_COLLECTION.extensionKeys);

  return {
    /** The learner's key, or null when they have none yet. */
    async readKeyOfLearner(learnerId) {
      return (await extensionKeyCollection().doc(learnerId).get()).data()?.key || null;
    },

    /** Replaces the learner's key. `createdAt` is given by the caller (the service owns the clock). */
    async writeKeyOfLearner(learnerId, key, createdAt) {
      await extensionKeyCollection().doc(learnerId).set({ key, createdAt });
    },

    /** The learner the key belongs to, or null when no learner has it. */
    async findLearnerIdByKey(key) {
      const keyOwners = await extensionKeyCollection().where('key', '==', key).limit(1).get();
      return keyOwners.empty ? null : keyOwners.docs[0].id;
    },
  };
}
