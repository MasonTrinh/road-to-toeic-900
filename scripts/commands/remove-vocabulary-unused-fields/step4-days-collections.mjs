import { countRemovedFields, hasRemovedField, withoutRemovedFields } from './fields.mjs';

// days/{slug}/collections/vocabulary: the compatibility copy push-content writes next to the bundle.
// Firestore's own data only. One doc per write, each only if unchanged since it was read.
export async function removeFromDaysCollections({ db, dryRun }) {
  const result = { docs: 0, docsChanged: 0, wordsWithField: {}, bytesSaved: 0, failures: 0 };
  const days = await db.collection('days').get();
  const refs = days.docs.map((day) => day.ref.collection('collections').doc('vocabulary'));
  const docs = refs.length ? await db.getAll(...refs) : [];

  for (const doc of docs.filter((one) => one.exists)) {
    result.docs += 1;
    try {
      const items = doc.get('items');
      if (!Array.isArray(items) || !items.some(hasRemovedField)) continue;
      result.docsChanged += 1;
      countRemovedFields(items, result.wordsWithField);
      const cleaned = items.map(withoutRemovedFields);
      result.bytesSaved += Buffer.byteLength(JSON.stringify(items)) - Buffer.byteLength(JSON.stringify(cleaned));
      if (!dryRun) await doc.ref.update({ items: cleaned }, { lastUpdateTime: doc.updateTime });
    } catch (error) {
      result.failures += 1;
      console.error(`step4 ${doc.ref.path}: ${error.message}`);
    }
  }
  return result;
}
