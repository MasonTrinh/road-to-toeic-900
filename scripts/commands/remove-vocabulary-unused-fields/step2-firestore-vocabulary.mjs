import { FieldValue } from 'firebase-admin/firestore';
import { REMOVED_WORD_FIELDS } from './fields.mjs';

// vocabulary/{id}: one word per doc. Each update only goes through if the doc is unchanged since it was read.
export async function removeFromVocabularyDocs({ db, dryRun, batchSize }) {
  const result = { docs: 0, docsWithField: {}, failures: 0 };
  const snapshot = await db.collection('vocabulary').get();
  result.docs = snapshot.size;
  for (const field of REMOVED_WORD_FIELDS) result.docsWithField[field] = snapshot.docs.filter((doc) => doc.get(field) !== undefined).length;
  const targets = snapshot.docs.filter((doc) => REMOVED_WORD_FIELDS.some((field) => doc.get(field) !== undefined));
  if (dryRun) return result;

  const deletes = Object.fromEntries(REMOVED_WORD_FIELDS.map((field) => [field, FieldValue.delete()]));
  for (let start = 0; start < targets.length; start += batchSize) {
    const chunk = targets.slice(start, start + batchSize);
    try {
      const batch = db.batch();
      for (const doc of chunk) batch.update(doc.ref, deletes, { lastUpdateTime: doc.updateTime });
      await batch.commit();
    } catch (error) {
      result.failures += chunk.length;
      console.error(`step2 batch of ${chunk.length} (first id ${chunk[0].id}): ${error.message}`);
    }
  }
  return result;
}
