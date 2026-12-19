// Writes the docs the web computed with docsFor() (packages/shared/progress/shape.js).
// The server owns `syncedAt`, so a client value is dropped.

export async function pushProgressChanges({ progressRepository }, learnerId, documentWrites) {
  const writesWithoutClientSyncTime = documentWrites.map(({ collection, id, data }) => {
    const { syncedAt, ...dataWithoutSyncedAt } = data;
    return { collection, id, data: dataWithoutSyncedAt };
  });
  await progressRepository.mergeDocuments(learnerId, writesWithoutClientSyncTime);
  return writesWithoutClientSyncTime.length;
}
