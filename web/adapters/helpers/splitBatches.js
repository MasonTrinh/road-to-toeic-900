// Splits items into requests that each stay under a count limit AND a size limit (the size is the JSON
// text length). An item bigger than the size limit still goes out, alone: the server decides about it.

/**
 * @param {unknown[]} items
 * @param {{ maxCount: number, maxBytes: number }} limits
 * @returns {unknown[][]} the batches, in order
 */
export function splitBatches(items, { maxCount, maxBytes }) {
  const batches = [];
  let current = [];
  let bytes = 0;
  for (const item of items) {
    const size = JSON.stringify(item).length;
    if (current.length && (current.length >= maxCount || bytes + size > maxBytes)) {
      batches.push(current);
      current = [];
      bytes = 0;
    }
    current.push(item);
    bytes += size;
  }
  if (current.length) batches.push(current);
  return batches;
}
