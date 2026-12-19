// Personal keys in `extensionKeys/{uid}` = { key, createdAt }.
// Browsers have no access to this collection (firestore.rules); only the server reads it.

const EXTENSION_KEY_COLLECTION = 'extensionKeys';

export function keyRepository(firestoreDatabase) {
  const extensionKeyCollection = () => firestoreDatabase().collection(EXTENSION_KEY_COLLECTION);

  return {
    async readKeyOfLearner(learnerId) {
      return (await extensionKeyCollection().doc(learnerId).get()).data()?.key || null;
    },

    /** Replaces the learner's key. `createdAt` is given by the caller (the service owns the clock). */
    async writeKeyOfLearner(learnerId, key, createdAt) {
      await extensionKeyCollection().doc(learnerId).set({ key, createdAt });
    },

    async findLearnerIdByKey(key) {
      const found = await extensionKeyCollection().where('key', '==', key).limit(1).get();
      return found.empty ? null : found.docs[0].id;
    },
  };
}
