// Listening rules: which choices a set has, when it counts. Outside the screens
// because list and exercise screens both need them, and new question types break here.

export const CHOICES = ['A', 'B', 'C', 'D'];

/**
 * A set's choices. Part 1 and Part 3 have four (A–D), Part 2 only three (A–C):
 * showing D on Part 2 would offer an option that does not exist.
 */
export const choicesOf = (set) => set?.choices || CHOICES;

/** Explicit choice homework remains usable while its answer key is unavailable. */
export const usesDictation = (set, writing) => writing || (!set.hasKey && set.mode !== 'choice');

/**
 * Whether the set has a prompt photo. Only Part 1 describes pictures; Part 2 (Q&A)
 * and Part 3 (conversations) have none, so no "missing image" box there.
 * Sets with no `part` count as Part 1.
 */
export const hasPhoto = (set) => set?.showPhoto !== false && (set?.part || 1) === 1;

/** Number of correctly answered questions in a set. */
export const countCorrect = (set, listen) =>
  set.questions.filter((q) => listen[q.id]?.correct).length;
