// Matching what the learner types. " Cap " must still count as "cap".

/** Normalise for comparison: trim and lower-case. */
export const norm = (s) => (s || '').trim().toLowerCase();

/** Does `value` match any accepted spelling. */
export const matchesAny = (value, accepted) =>
  accepted.filter(Boolean).some((a) => norm(a) === norm(value));

/** Does `haystack` contain `needle`, both normalised. */
export const includesNorm = (haystack, needle) => norm(haystack).includes(norm(needle));
