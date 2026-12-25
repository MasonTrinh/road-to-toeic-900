export const LESSONS_PER_PHASE = 10;

/**
 * A Phase is 10 consecutive lessons by lesson number: 1–10 is Phase 1, 11–20 is Phase 2…
 * Computed from `no`, not from a stored `phase` field, so a new lesson lands in the right
 * Phase without manual edits.
 */
export const phaseOf = (day) => Math.max(1, Math.ceil((day.no || 1) / LESSONS_PER_PHASE));

export function lessonPhases(days) {
  const groups = new Map();
  for (const day of days) {
    const phase = phaseOf(day);
    if (!groups.has(phase)) groups.set(phase, []);
    groups.get(phase).push(day);
  }
  return [...groups].sort(([a], [b]) => a - b).map(([phase, lessons]) => ({
    phase,
    days: [...lessons].sort((a, b) => a.no - b.no),
  }));
}

/**
 * The lessons of a Phase in words.
 * @param {{days: {no: number}[]}} group - One item of lessonPhases().
 * @returns {string} "Lessons 1–10", or "Lesson 31" when there is only one.
 */
export function phaseRangeText({ days }) {
  return days.length === 1 ? `Lesson ${days[0].no}` : `Lessons ${days[0].no}–${days.at(-1).no}`;
}
