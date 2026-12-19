import { planDocUpdate, updateObject } from './firestore-docs.mjs';
import { addCounts, extraKeysFor, levelKeysFor, reportSetsWithoutChoices } from './strip.mjs';

/** Firestore {collection}/{id}: one doc per item. `vocabulary` is included for the singular `sourceUrl` words still carry. */
export async function planItemDocs({ source, collections }) {
  const result = { perCollection: {}, bytesSaved: 0, unexpectedChanges: 0, failures: 0 };
  const updates = [];
  for (const collection of collections) {
    const docs = await source.collection(collection);
    const stats = { docs: docs.length, docsChanged: 0, removed: {} };
    for (const doc of docs) {
      if (collection === 'listening') result.failures += reportSetsWithoutChoices(doc.ref.path, [doc.data()]);
      const plan = planDocUpdate(doc.data(), { extraKeys: extraKeysFor(collection), ...levelKeysFor(collection) });
      if (!Object.keys(plan.counts).length) continue;
      stats.docsChanged += 1;
      addCounts(stats.removed, plan.counts);
      result.bytesSaved += plan.bytesSaved;
      result.unexpectedChanges += plan.unexpectedChanges;
      updates.push({ ref: doc.ref, update: updateObject(plan), updateTime: doc.updateTime });
    }
    result.perCollection[collection] = stats;
  }
  return { result, updates };
}
