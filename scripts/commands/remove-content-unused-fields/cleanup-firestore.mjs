import { createDocSource } from './doc-source.mjs';
import { commitInChunks } from './firestore-docs.mjs';
import { planItemDocs } from './step2-firestore-items.mjs';
import { planDaysManifestsExam } from './step3-firestore-days-manifests-exam.mjs';
import { planBundlesAndDayCopies } from './step4-firestore-bundles.mjs';

const ITEM_COLLECTIONS = ['exercises', 'listening', 'grammar', 'theory', 'vocabulary'];

/**
 * Steps 2-4 on Firestore: read every doc once, plan all edits, then (real run only) write each doc at most once.
 * A doc is written only if it is unchanged since it was read (lastUpdateTime), so a push-content in between fails
 * that doc (reported, rerun later) instead of being overwritten.
 */
export async function cleanFirestore({ db, dryRun, batchSize }) {
  const source = createDocSource(db);
  const step2 = await planItemDocs({ source, collections: ITEM_COLLECTIONS });
  const step3 = await planDaysManifestsExam({ source });
  const step4 = await planBundlesAndDayCopies({ source });
  const summary = {
    step2FirestoreItems: { ...step2.result, failures: 0 },
    step3FirestoreDaysManifestsExam: { ...step3.result, failures: 0 },
    step4FirestoreBundlesAndDayCopies: { ...step4.result, failures: 0 },
  };
  if (dryRun) return summary;

  // One doc per commit for bundles: all of them in one commit came to 8.95 MiB against Firestore's 10 MiB limit.
  await commitInChunks(db, [...step2.updates, ...step3.updates], batchSize, 'items/days', summary.step3FirestoreDaysManifestsExam);
  await commitInChunks(db, step4.updates, 1, 'bundles', summary.step4FirestoreBundlesAndDayCopies);
  for (const doc of step4.deletes) {
    try {
      await doc.ref.delete({ lastUpdateTime: doc.updateTime });
    } catch (error) {
      summary.step4FirestoreBundlesAndDayCopies.failures += 1;
      console.error(`delete ${doc.ref.path}: ${error.message}`);
    }
  }
  return summary;
}
