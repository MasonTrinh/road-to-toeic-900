// A saved exam attempt moved to the renamed paper ids (scripts/commands/rename-exam-forms/rename.mjs).
// Pure, used by index.mjs and scripts/test-exam-form-rename.mjs.

import { newFormIdFor } from '../rename-exam-forms/rename.mjs';

/**
 * The attempt with its paper id and question ids under the new paper id.
 * @param {{ paperId: string, answers?: Array<{ id: string }> }} attempt - progress/{uid}/exams/{id}.attempt,
 *   e.g. { paperId: "thaylong-2023-test-3", answers: [{ id: "thaylong-2023-test-3-q1", … }] }
 * @returns {object | null} the moved copy, or null when the paper was not renamed (nothing to write)
 */
export function migratedAttempt(attempt) {
  const oldFormId = attempt?.paperId;
  if (typeof oldFormId !== 'string') return null;
  const newFormId = newFormIdFor(oldFormId);
  if (newFormId === oldFormId) return null;
  const answers = (attempt.answers || []).map((answer) =>
    answer.id?.startsWith(`${oldFormId}-`)
      ? { ...answer, id: `${newFormId}${answer.id.slice(oldFormId.length)}` }
      : answer,
  );
  return { ...attempt, paperId: newFormId, answers };
}
