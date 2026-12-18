import { commitInChunks, planDocUpdate, updateObject } from './firestore-docs.mjs';
import { addCounts, extraKeysFor } from './strip.mjs';

/**
 * Firestore bundles/{slug}: the lesson's collections side by side (one top-level field per collection, plus `day`).
 * Also days/{slug}/collections/{name}, the compatibility copy push-content writes next to the bundle.
 */
export async function removeFromBundles({ db, dryRun, batchSize }) {
  const result = { bundles: {}, daysCollections: {}, bytesSaved: 0, unexpectedChanges: 0, failures: 0 };
  const updates = [];

  const bundles = await db.collection('bundles').get();
  result.bundles = { docs: bundles.size, docsChanged: 0, removed: {} };
  for (const doc of bundles.docs) {
    const plan = planDocUpdate(doc.data(), { extraKeysByField: { listening: extraKeysFor('listening') } });
    collect(result.bundles, plan, doc.ref);
  }

  const days = await db.collection('days').get();
  result.daysCollections = { docs: 0, docsChanged: 0, removed: {} };
  for (const day of days.docs) {
    const copies = await day.ref.collection('collections').get();
    result.daysCollections.docs += copies.size;
    for (const doc of copies.docs) {
      collect(result.daysCollections, planDocUpdate(doc.data(), { extraKeys: extraKeysFor(doc.id) }), doc.ref);
    }
  }

  if (!dryRun) await commitInChunks(db, updates, batchSize, 'step4', result);
  return result;

  function collect(stats, plan, ref) {
    if (!Object.keys(plan.counts).length) return;
    stats.docsChanged += 1;
    addCounts(stats.removed, plan.counts);
    result.bytesSaved += plan.bytesSaved;
    result.unexpectedChanges += plan.unexpectedChanges;
    updates.push({ ref, update: updateObject(plan) });
  }
}
