import { commitInChunks, planDocUpdate, updateObject } from './firestore-docs.mjs';
import { addCounts } from './strip.mjs';

const TARGETS = [
  { collection: 'days', topLevelKeys: [] },
  { collection: 'manifests', topLevelKeys: [] },
  { collection: 'exam', topLevelKeys: ['note'] },
];

/** Firestore days/{slug}, manifests/{slug} and exam/{form}. */
export async function removeFromDaysManifestsExam({ db, dryRun, batchSize }) {
  const result = { perCollection: {}, bytesSaved: 0, unexpectedChanges: 0, failures: 0 };
  const updates = [];
  for (const { collection, topLevelKeys } of TARGETS) {
    const snapshot = await db.collection(collection).get();
    const stats = { docs: snapshot.size, docsChanged: 0, removed: {} };
    for (const doc of snapshot.docs) {
      const plan = planDocUpdate(doc.data(), { topLevelKeys });
      if (!Object.keys(plan.counts).length) continue;
      stats.docsChanged += 1;
      addCounts(stats.removed, plan.counts);
      result.bytesSaved += plan.bytesSaved;
      result.unexpectedChanges += plan.unexpectedChanges;
      updates.push({ ref: doc.ref, update: updateObject(plan), updateTime: doc.updateTime });
    }
    result.perCollection[collection] = stats;
  }
  if (!dryRun) await commitInChunks(db, updates, batchSize, 'step3', result);
  return result;
}
