import { commitInChunks, planDocUpdate, updateObject } from './firestore-docs.mjs';
import { addCounts, extraKeysFor } from './strip.mjs';

/**
 * Firestore bundles/{slug}: the lesson's collections side by side (one top-level field per collection, plus `day`).
 * Also days/{slug}/collections/{name}, the compatibility copy push-content writes next to the bundle.
 */
export async function removeFromBundles({ db, dryRun }) {
  const result = { bundles: {}, daysCollections: {}, bytesSaved: 0, unexpectedChanges: 0, failures: 0 };
  const updates = [];

  const bundles = await db.collection('bundles').get();
  result.bundles = { docs: bundles.size, docsChanged: 0, removed: {} };
  for (const doc of bundles.docs) {
    const plan = planDocUpdate(doc.data(), { extraKeysByField: { listening: extraKeysFor('listening') } });
    collect(result.bundles, plan, doc);
  }

  const days = await db.collection('days').get();
  result.daysCollections = { docs: 0, docsChanged: 0, removed: {} };
  for (const day of days.docs) {
    const copies = await day.ref.collection('collections').get();
    result.daysCollections.docs += copies.size;
    for (const doc of copies.docs) {
      collect(result.daysCollections, planDocUpdate(doc.data(), { extraKeys: extraKeysFor(doc.id) }), doc);
    }
  }

  // One doc per commit: all 141 docs in one commit came to 8.95 MiB against Firestore's 10 MiB limit.
  if (!dryRun) await commitInChunks(db, updates, 1, 'step4', result);
  return result;

  function collect(stats, plan, doc) {
    if (!Object.keys(plan.counts).length) return;
    stats.docsChanged += 1;
    addCounts(stats.removed, plan.counts);
    result.bytesSaved += plan.bytesSaved;
    result.unexpectedChanges += plan.unexpectedChanges;
    updates.push({ ref: doc.ref, update: updateObject(plan), updateTime: doc.updateTime });
  }
}
