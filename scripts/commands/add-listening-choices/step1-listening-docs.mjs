import { withDefaultChoices } from './add-choices.mjs';

/** Firestore listening/{id}: one doc per set; the update is just { choices }. */
export async function planListeningDocs({ source }) {
  const docs = await source.collection('listening');
  const result = { docs: docs.length, docsChanged: 0, choicesAdded: 0, unexpectedChanges: 0, failures: 0 };
  const updates = [];
  for (const doc of docs) {
    const { sets: [set], added, unexpectedChanges } = withDefaultChoices([doc.data()]);
    result.unexpectedChanges += unexpectedChanges;
    if (!added) continue;
    result.docsChanged += 1;
    result.choicesAdded += added;
    updates.push({ ref: doc.ref, update: { choices: set.choices }, updateTime: doc.updateTime });
  }
  return { result, updates };
}
