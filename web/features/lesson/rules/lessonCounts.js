/**
 * What a lesson holds, in words. Only what it has: "0 words" would be noise.
 * @param {{counts: object, exerciseLabel?: string}} day - One item of the lesson list.
 * @returns {string} "60 words · 41 listening questions"
 */
export function lessonCountsText({ counts, exerciseLabel }) {
  const { grammar = 0, vocabulary = 0, exercises = 0, listening = 0 } = counts;
  return [
    grammar > 0 && `${grammar} structures`,
    vocabulary > 0 && `${vocabulary} words`,
    exercises > 0 && `${exercises} ${exerciseLabel ? 'reading questions' : 'grammar questions'}`,
    listening > 0 && `${listening} listening questions`,
  ]
    .filter(Boolean)
    .join(' · ');
}
