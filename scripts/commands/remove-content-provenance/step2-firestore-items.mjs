import { commitInChunks, planDocUpdate, updateObject } from './firestore-docs.mjs';
import { addCounts, extraKeysFor } from './strip.mjs';

/** Firestore {collection}/{id}: one doc per item. `vocabulary` is included for the singular `sourceUrl` words still carry. */
export async function removeFromItemDocs({ db, collections, dryRun, batchSize }) {
  const result = { perCollection: {}, bytesSaved: 0, unexpectedChanges: 0, failures: 0 };
  const updates = [];
  for (const collection of collections) {
    const snapshot = await db.collection(collection).get();
    const stats = { docs: snapshot.size, docsChanged: 0, removed: {} };
    for (const doc of snapshot.docs) {
      const plan = planDocUpdate(doc.data(), { extraKeys: extraKeysFor(collection) });
      if (!Object.keys(plan.counts).length) continue;
      stats.docsChanged += 1;
      addCounts(stats.removed, plan.counts);
      result.bytesSaved += plan.bytesSaved;
      result.unexpectedChanges += plan.unexpectedChanges;
      updates.push({ ref: doc.ref, update: updateObject(plan), updateTime: doc.updateTime });
    }
    result.perCollection[collection] = stats;
  }
  if (!dryRun) await commitInChunks(db, updates, batchSize, 'step2', result);
  return result;
}
