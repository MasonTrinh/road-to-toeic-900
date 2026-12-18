/**
 * Reads each Firestore collection at most once per run: the steps share the docs, so a dry run or a real run costs
 * one read per document (about 2,500 in all) however many steps look at it.
 */
export function createDocSource(db) {
  const cache = new Map();
  const read = (key, query) => {
    if (!cache.has(key)) cache.set(key, query().then((snapshot) => snapshot.docs));
    return cache.get(key);
  };
  return {
    collection: (name) => read(name, () => db.collection(name).get()),
    /** days/{slug}/collections/{name}, all days in one query. */
    /** Only the named docs (a missing one is skipped), e.g. days/{slug}/collections/listening for a few slugs. */
    documents: (paths) => read(paths.join('|'), async () => ({ docs: (await db.getAll(...paths.map((docPath) => db.doc(docPath)))).filter((doc) => doc.exists) })),
    dayCopies: () => read('days/*/collections/*', () => db.collectionGroup('collections').get()),
  };
}
