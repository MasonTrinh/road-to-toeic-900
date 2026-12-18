// A vocabulary word's # is its position in the Day's list (1-based). No imports.

/** → a copy of `words` with `no` = position. */
export function numberByPosition(words) {
  return words.map((word, index) => ({ ...word, no: index + 1 }));
}
