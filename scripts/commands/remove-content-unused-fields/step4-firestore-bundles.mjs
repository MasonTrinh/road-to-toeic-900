import { planDocUpdate, updateObject } from './firestore-docs.mjs';
import { addCounts, extraKeysFor, levelKeysFor, reportSetsWithoutChoices } from './strip.mjs';
import { withoutQuizFromBundle } from './quiz-section.mjs';

/**
 * Firestore bundles/{slug}: the lesson's collections side by side (one top-level field per collection, plus `day`).
 * Also days/{slug}/collections/{name}, the older copy push-content writes next to the bundle. The `quiz` copy and the
 * quiz/{id} docs are not edited but deleted.
 */
export async function planBundlesAndDayCopies({ source }) {
  const result = { bundles: {}, daysCollections: {}, quizDocsToDelete: 0, bytesSaved: 0, unexpectedChanges: 0, failures: 0 };
  const updates = [];
  const deletes = [];

  const bundles = await source.collection('bundles');
  result.bundles = { docs: bundles.length, docsChanged: 0, removed: {} };
  for (const doc of bundles) {
    result.failures += reportSetsWithoutChoices(doc.ref.path, doc.data().listening?.items || []);
    const plan = planDocUpdate(doc.data(), {
      extraKeysByField: { listening: extraKeysFor('listening'), exercises: extraKeysFor('exercises') },
      levelKeysByField: { listening: levelKeysFor('listening'), exercises: levelKeysFor('exercises') },
      transform: withoutQuizFromBundle, transformLabel: 'quizSection',
    });
    collect(result.bundles, plan, doc);
  }

  const copies = await source.dayCopies();
  result.daysCollections = { docs: copies.length, docsChanged: 0, removed: {} };
  for (const doc of copies) {
    if (doc.id === 'quiz') { deletes.push(doc); continue; }
    if (doc.id === 'listening') result.failures += reportSetsWithoutChoices(doc.ref.path, doc.data().items || []);
    collect(result.daysCollections, planDocUpdate(doc.data(), { extraKeys: extraKeysFor(doc.id), ...levelKeysFor(doc.id) }), doc);
  }

  for (const doc of await source.collection('quiz')) deletes.push(doc);
  result.quizDocsToDelete = deletes.length;
  return { result, updates, deletes };

  function collect(stats, plan, doc) {
    if (!Object.keys(plan.counts).length) return;
    stats.docsChanged += 1;
    addCounts(stats.removed, plan.counts);
    result.bytesSaved += plan.bytesSaved;
    result.unexpectedChanges += plan.unexpectedChanges;
    updates.push({ ref: doc.ref, update: updateObject(plan), updateTime: doc.updateTime });
  }
}
