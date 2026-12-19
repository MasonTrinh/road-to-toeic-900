// Writes the docs the web computed with docsFor() (packages/shared/progress/shape.js).
// The server owns `syncedAt`, so a client value is dropped.

/**
 * Writes the docs the web computed with docsFor() (packages/shared/progress/shape.js). The server owns
 * `syncedAt`, so a client value is dropped.
 * @param {Dependencies} dependencies - uses progressRepository
 * @param {string} learnerId - the learner's Firebase uid
 * @param {{ collection: string, id: string, data: object }[]} documentWrites - the docs to merge
 * @returns {Promise<number>} how many docs were written
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function pushProgressChanges({ progressRepository }, learnerId, documentWrites) {
  const writesWithoutClientSyncTime = documentWrites.map(({ collection, id, data }) => {
    const { syncedAt, ...dataWithoutSyncedAt } = data;
    return { collection, id, data: dataWithoutSyncedAt };
  });
  await progressRepository.mergeDocuments(learnerId, writesWithoutClientSyncTime);
  return writesWithoutClientSyncTime.length;
}
