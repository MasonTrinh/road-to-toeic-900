import { countRemovedFields, hasRemovedField, withoutRemovedFields } from './fields.mjs';

// A bundle holds the lesson's collections side by side: bundles/{slug}.vocabulary.items[] (see buildBundle in scripts/lib/content.mjs).
// One doc per write, each only if unchanged since it was read.
export async function removeFromBundles({ db, dryRun }) {
  const result = { bundles: 0, bundlesChanged: 0, wordsWithField: {}, bytesSaved: 0, failures: 0 };
  const snapshot = await db.collection('bundles').get();
  result.bundles = snapshot.size;

  for (const doc of snapshot.docs) {
    try {
      const items = doc.get('vocabulary.items');
      if (!Array.isArray(items) || !items.some(hasRemovedField)) continue;
      result.bundlesChanged += 1;
      countRemovedFields(items, result.wordsWithField);
      const cleaned = items.map(withoutRemovedFields);
      result.bytesSaved += Buffer.byteLength(JSON.stringify(items)) - Buffer.byteLength(JSON.stringify(cleaned));
      if (!dryRun) await doc.ref.update({ 'vocabulary.items': cleaned }, { lastUpdateTime: doc.updateTime });
    } catch (error) {
      result.failures += 1;
      console.error(`step3 bundles/${doc.id}: ${error.message}`);
    }
  }
  return result;
}
