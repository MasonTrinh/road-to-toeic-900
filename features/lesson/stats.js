// Counts derived from a lesson. Several screens need them, so they live here.

/** Number of listening questions in a lesson. */
export const countQuestions = (day) =>
  day.listening.reduce((n, set) => n + set.questions.length, 0);

/** Number of questions across a lesson's exercise sets (grammar, reading, rewrite). */
export const countExercises = (day) =>
  day.exercises.reduce((n, set) => n + set.questions.length, 0);
