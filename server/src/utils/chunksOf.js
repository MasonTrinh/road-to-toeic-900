// List helper for anything that must be done in limited pieces (Firestore batches).

/**
 * Splits a list into consecutive pieces of at most `size` items: [1, 2, 3] by 2 → [[1, 2], [3]].
 * @param {T[]} items - the list
 * @param {number} size - the most items in one piece
 * @returns {T[][]} the pieces, in order; [] for an empty list
 * @template T
 */
export function chunksOf(items, size) {
  const chunks = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}
