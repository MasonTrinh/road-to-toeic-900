// Personal keys in `extensionKeys/{uid}` = { key, createdAt }.
// Browsers have no access to this collection (firestore.rules); only the server reads it.

const COLLECTION = 'extensionKeys';

export function keyRepository(db) {
  return {
    async keyOf(uid) {
      return (await db().collection(COLLECTION).doc(uid).get()).data()?.key || null;
    },

    /** Replaces the learner's key. `createdAt` is given by the caller (the service owns the clock). */
    async saveKey(uid, key, createdAt) {
      await db().collection(COLLECTION).doc(uid).set({ key, createdAt });
    },

    async uidOfKey(key) {
      const found = await db().collection(COLLECTION).where('key', '==', key).limit(1).get();
      return found.empty ? null : found.docs[0].id;
    },
  };
}
