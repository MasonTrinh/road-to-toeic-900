import { FieldValue } from 'firebase-admin/firestore';

export async function removeFromVocabularyDocs({ db, dryRun, batchSize }) {
  const result = { docs: 0, docsWithSource: 0, failures: 0 };
  const snapshot = await db.collection('vocabulary').get();
  result.docs = snapshot.size;
  const targets = snapshot.docs.filter((doc) => doc.get('source') !== undefined);
  result.docsWithSource = targets.length;
  if (dryRun) return result;

  for (let start = 0; start < targets.length; start += batchSize) {
    const chunk = targets.slice(start, start + batchSize);
    try {
      const batch = db.batch();
      for (const doc of chunk) batch.update(doc.ref, { source: FieldValue.delete() });
      await batch.commit();
    } catch (error) {
      result.failures += chunk.length;
      console.error(`step2 batch of ${chunk.length} (first id ${chunk[0].id}): ${error.message}`);
    }
  }
  return result;
}
