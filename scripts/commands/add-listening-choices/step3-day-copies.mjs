import { withDefaultChoices } from './add-choices.mjs';

/** Firestore days/{slug}/collections/listening, the older copy push-content writes next to the bundle: `items` is rewritten. */
export async function planDayCopies({ source, slugs }) {
  const docs = await source.documents(slugs.map((slug) => `days/${slug}/collections/listening`));
  const result = { docs: docs.length, docsChanged: 0, choicesAdded: 0, unexpectedChanges: 0, failures: 0 };
  const updates = [];
  for (const doc of docs) {
    const items = doc.data().items;
    if (!Array.isArray(items)) continue;
    const { sets, added, unexpectedChanges } = withDefaultChoices(items);
    result.unexpectedChanges += unexpectedChanges;
    if (!added) continue;
    result.docsChanged += 1;
    result.choicesAdded += added;
    updates.push({ ref: doc.ref, update: { items: sets }, updateTime: doc.updateTime });
  }
  return { result, updates };
}
