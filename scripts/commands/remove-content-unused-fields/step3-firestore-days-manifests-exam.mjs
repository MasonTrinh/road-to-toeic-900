import { planDocUpdate, updateObject } from './firestore-docs.mjs';
import { addCounts, levelKeysFor } from './strip.mjs';
import { withoutQuizFromDay, withoutQuizFromManifest } from './quiz-section.mjs';

const TARGETS = [
  { collection: 'days', topLevelKeys: [], transform: withoutQuizFromDay },
  { collection: 'manifests', topLevelKeys: [], transform: withoutQuizFromManifest },
  { collection: 'exam', topLevelKeys: ['note'], transform: null },
];

/** Firestore days/{slug}, manifests/{slug} and exam/{form}. The removed `quiz` collection also leaves days and manifests. */
export async function planDaysManifestsExam({ source }) {
  const result = { perCollection: {}, bytesSaved: 0, unexpectedChanges: 0 };
  const updates = [];
  for (const { collection, topLevelKeys, transform } of TARGETS) {
    const docs = await source.collection(collection);
    const stats = { docs: docs.length, docsChanged: 0, removed: {} };
    for (const doc of docs) {
      const plan = planDocUpdate(doc.data(), { ...levelKeysFor(collection), topLevelKeys, transform, transformLabel: 'quizSection' });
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
