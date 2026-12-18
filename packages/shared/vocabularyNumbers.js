// A vocabulary word's # is its position in the Day's list (1-based). Any stored `no` is ignored,
// so old data (Day 2 restarts at 1) and cleaned data show the same numbers. No imports.

/** → a copy of `words` with `no` = position. */
export function numberByPosition(words) {
  return words.map((word, index) => ({ ...word, no: index + 1 }));
}
