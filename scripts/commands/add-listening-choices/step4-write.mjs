import { commitInChunks } from '../remove-content-unused-fields/firestore-docs.mjs';

/** Writes the planned updates; commitInChunks counts a failed commit in the step's result and logs its first path. */
export async function writeUpdates({ db, batchSize, summary, listeningUpdates, bundleUpdates, dayCopyUpdates }) {
  await commitInChunks(db, listeningUpdates, batchSize, 'listening', summary.step1ListeningDocs);
  // One bundle per commit: a bundle can be close to Firestore's 1 MiB doc limit.
  await commitInChunks(db, bundleUpdates, 1, 'bundles', summary.step2Bundles);
  await commitInChunks(db, dayCopyUpdates, batchSize, 'day copies', summary.step3DayCopies);
}
