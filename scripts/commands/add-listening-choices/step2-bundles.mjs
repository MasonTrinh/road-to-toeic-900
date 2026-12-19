import { withDefaultChoices } from './add-choices.mjs';

/**
 * Firestore bundles/{slug}: the `listening` field is rewritten whole (items with `choices`); nothing else in the bundle
 * is touched. `sourceHash` and `builtAt` stay: they describe the library the bundle was built from, the app drops them on read.
 */
export async function planBundles({ source }) {
  const bundles = await source.collection('bundles');
  const result = { docs: bundles.length, docsChanged: 0, choicesAdded: 0, unexpectedChanges: 0, failures: 0 };
  const updates = [];
  for (const doc of bundles) {
    const listening = doc.data().listening;
    if (!Array.isArray(listening?.items)) continue;
    const { sets, added, unexpectedChanges } = withDefaultChoices(listening.items);
    result.unexpectedChanges += unexpectedChanges;
    if (!added) continue;
    result.docsChanged += 1;
    result.choicesAdded += added;
    updates.push({ ref: doc.ref, update: { listening: { ...listening, items: sets } }, updateTime: doc.updateTime });
  }
  return { result, updates, slugs: bundles.map((doc) => doc.id) };
}
