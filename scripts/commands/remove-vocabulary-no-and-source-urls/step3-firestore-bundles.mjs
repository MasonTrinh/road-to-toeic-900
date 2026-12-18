// A bundle holds the lesson's collections side by side: bundles/{slug}.vocabulary.items[] (see buildBundle in scripts/lib/content.mjs).
export async function removeFromBundles({ db, dryRun }) {
  const result = { bundles: 0, bundlesChanged: 0, wordsWithNo: 0, wordsWithSourceUrls: 0, bytesSaved: 0, failures: 0 };
  const snapshot = await db.collection('bundles').get();
  result.bundles = snapshot.size;

  for (const doc of snapshot.docs) {
    try {
      const items = doc.get('vocabulary.items');
      if (!Array.isArray(items)) continue;
      const withNo = items.filter((word) => word && word.no !== undefined);
      const withSourceUrls = items.filter((word) => word && word.sourceUrls !== undefined);
      if (!withNo.length && !withSourceUrls.length) continue;
      result.bundlesChanged += 1;
      result.wordsWithNo += withNo.length;
      result.wordsWithSourceUrls += withSourceUrls.length;
      const cleaned = items.map(({ no, sourceUrls, ...word }) => word);
      result.bytesSaved += Buffer.byteLength(JSON.stringify(items)) - Buffer.byteLength(JSON.stringify(cleaned));
      if (!dryRun) await doc.ref.update({ 'vocabulary.items': cleaned });
    } catch (error) {
      result.failures += 1;
      console.error(`step3 bundles/${doc.id}: ${error.message}`);
    }
  }
  return result;
}
