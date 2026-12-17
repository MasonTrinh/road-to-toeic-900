// Writes the docs the web computed with docsFor() (packages/shared/progress/shape.js).
// The server owns `syncedAt`, so a client value is dropped.

export async function pushChanges({ progressRepository }, uid, writes) {
  const clean = writes.map(({ collection, id, data }) => {
    const { syncedAt, ...rest } = data;
    return { collection, id, data: rest };
  });
  await progressRepository.write(uid, clean);
  return { written: clean.length };
}
