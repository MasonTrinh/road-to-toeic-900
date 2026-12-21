/** What the learner does in a set; the position is the TOEIC Part, so the first entry is "unknown". */
const TASK_BY_PART = [
  '',
  'Look at the photo, listen and choose',
  'Listen to the question and choose the response',
  'Listen to the conversation and choose',
  'Listen to the talk and choose',
  'Choose the word to complete the sentence',
  'Complete the passage',
  'Read the passage and choose',
];

/**
 * The message key of the one-line description under a set title.
 * A listening set with no `part` is Part 1; an exercise set with no `part` gets no line.
 * @param {{part?: number}} set - The practice or listening set.
 * @param {{listening: boolean, dictation?: boolean}} mode - Which list the set is in, and whether it is written out.
 * @returns {string} The key, or '' when the Part is unknown.
 */
export function setTaskLabel(set, { listening, dictation = false }) {
  if (dictation) return 'Listen and write what you hear';
  return TASK_BY_PART[set.part || (listening ? 1 : 0)] || '';
}
