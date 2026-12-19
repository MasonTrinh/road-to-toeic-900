// A listening or exercise set's URL segment is its id without the leading Day prefix:
// "d1-p11" → "p11" (/day/day-1/listen/p11). The id itself never changes: progress is keyed on it. No imports.

export const DAY_PREFIX = /^d\d+-/;

/** → the set id without its leading `d<number>-`; an id without that prefix comes back as is. */
export function setPathFromId(id) {
  return String(id).replace(DAY_PREFIX, '');
}
