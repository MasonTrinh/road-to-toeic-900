import { hashOfKey } from './hashOfKey.mjs';

/**
 * apiKeys/{uid}: adds `keyHash` where only the plain `key` is stored. Safe to run again.
 * @param {object} options
 * @param {import('firebase-admin/firestore').Firestore} options.db - the database
 * @param {boolean} options.dryRun - true counts only, nothing is written
 * @returns {Promise<{ docs: number, toHash: number, written: number, failures: number }>}
 */
export async function addKeyHash({ db, dryRun }) {
  const snapshot = await db.collection('apiKeys').get();
  const targets = snapshot.docs.filter(
    (keyDocument) => keyDocument.get('key') && keyDocument.get('keyHash') !== hashOfKey(keyDocument.get('key')),
  );
  const result = { docs: snapshot.size, toHash: targets.length, written: 0, failures: 0 };
  if (dryRun) return result;

  for (const keyDocument of targets) {
    try {
      // Only if unchanged since it was read: a key reset meanwhile must not get the old key's hash.
      await keyDocument.ref.update(
        { keyHash: hashOfKey(keyDocument.get('key')) },
        { lastUpdateTime: keyDocument.updateTime },
      );
      result.written += 1;
    } catch (error) {
      result.failures += 1;
      console.error(`step1 apiKeys/${keyDocument.id}: ${error.message}`);
    }
  }
  return result;
}
