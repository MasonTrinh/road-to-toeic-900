import { FieldValue } from 'firebase-admin/firestore';
import { hashOfKey } from './hashOfKey.mjs';

/**
 * apiKeys/{uid}: deletes the plain `key`. The hash is written again in the same update, so a key the old API made
 * between step 1 and the deploy is not lost. Safe to run again.
 * @param {object} options
 * @param {import('firebase-admin/firestore').Firestore} options.db - the database
 * @param {boolean} options.dryRun - true counts only, nothing is written
 * @returns {Promise<{ docs: number, withPlainKey: number, written: number, failures: number }>}
 */
export async function removePlainKey({ db, dryRun }) {
  const snapshot = await db.collection('apiKeys').get();
  const targets = snapshot.docs.filter((keyDocument) => keyDocument.get('key'));
  const result = { docs: snapshot.size, withPlainKey: targets.length, written: 0, failures: 0 };
  if (dryRun) return result;

  for (const keyDocument of targets) {
    try {
      const change = { keyHash: hashOfKey(keyDocument.get('key')), key: FieldValue.delete() };
      await keyDocument.ref.update(change, { lastUpdateTime: keyDocument.updateTime });
      result.written += 1;
    } catch (error) {
      result.failures += 1;
      console.error(`step2 apiKeys/${keyDocument.id}: ${error.message}`);
    }
  }
  return result;
}
