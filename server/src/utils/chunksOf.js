// Splits a list into consecutive pieces of at most `size` items: [1, 2, 3] by 2 → [[1, 2], [3]].

export function chunksOf(items, size) {
  const chunks = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}
