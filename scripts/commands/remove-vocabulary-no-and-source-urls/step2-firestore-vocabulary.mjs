import { FieldValue } from 'firebase-admin/firestore';

export async function removeFromVocabularyDocs({ db, dryRun, batchSize }) {
  const result = { docs: 0, docsWithNo: 0, docsWithSourceUrls: 0, failures: 0 };
  const snapshot = await db.collection('vocabulary').get();
  result.docs = snapshot.size;
  const hasNo = (doc) => doc.get('no') !== undefined;
  const hasSourceUrls = (doc) => doc.get('sourceUrls') !== undefined;
  result.docsWithNo = snapshot.docs.filter(hasNo).length;
  result.docsWithSourceUrls = snapshot.docs.filter(hasSourceUrls).length;
  const targets = snapshot.docs.filter((doc) => hasNo(doc) || hasSourceUrls(doc));
  if (dryRun) return result;

  for (let start = 0; start < targets.length; start += batchSize) {
    const chunk = targets.slice(start, start + batchSize);
    try {
      const batch = db.batch();
      for (const doc of chunk) batch.update(doc.ref, { no: FieldValue.delete(), sourceUrls: FieldValue.delete() });
      await batch.commit();
    } catch (error) {
      result.failures += chunk.length;
      console.error(`step2 batch of ${chunk.length} (first id ${chunk[0].id}): ${error.message}`);
    }
  }
  return result;
}
