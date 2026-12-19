// A bundle holds the lesson's collections side by side: bundles/{slug}.vocabulary.items[] (see buildBundle in scripts/lib/content.mjs).
export async function removeFromBundles({ db, dryRun }) {
  const result = { bundles: 0, bundlesWithSource: 0, wordsWithSource: 0, bytesSaved: 0, failures: 0 };
  const snapshot = await db.collection('bundles').get();
  result.bundles = snapshot.size;

  for (const doc of snapshot.docs) {
    try {
      const items = doc.get('vocabulary.items');
      if (!Array.isArray(items)) continue;
      const withSource = items.filter((word) => word && word.source !== undefined);
      if (!withSource.length) continue;
      result.bundlesWithSource += 1;
      result.wordsWithSource += withSource.length;
      const cleaned = items.map(({ source, ...word }) => word);
      result.bytesSaved += Buffer.byteLength(JSON.stringify(items)) - Buffer.byteLength(JSON.stringify(cleaned));
      if (!dryRun) await doc.ref.update({ 'vocabulary.items': cleaned });
    } catch (error) {
      result.failures += 1;
      console.error(`step3 bundles/${doc.id}: ${error.message}`);
    }
  }
  return result;
}
