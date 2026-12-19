// Cuts a list into pieces of at most `size` items: chunk([1,2,3,4,5], 2) → [[1,2],[3,4],[5]].
// For requests that accept a limited number of ids at a time.

export function chunk(items, size) {
  const pieces = [];
  for (let i = 0; i < items.length; i += size) pieces.push(items.slice(i, i + size));
  return pieces;
}
