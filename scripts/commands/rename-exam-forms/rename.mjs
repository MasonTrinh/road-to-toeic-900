// How one exam paper is renamed and cleaned: ids say only the year (or series) and the test number, and the fields
// about where the paper came from are dropped. Pure functions, used by index.mjs and scripts/test-exam-form-rename.mjs.

import { setIdFor } from '../../lib/examItems.mjs';

/** Old ids of the course's papers: "thaylong-2023-3", "thaylong-2023-test-3" (production), "thaylong-actual-4". */
const COURSE_FORM_ID = /^thaylong-(\d{4}|actual|allnew)-(?:test-)?(\d+)$/;
/** Paper-level fields no screen reads: they only said where the paper was copied from. */
export const REMOVED_FORM_KEYS = ['source', 'note', 'sourceUrl', 'sourceExamId'];
/** Set- and question-level fields no screen reads (decision in docs/data-model.md: no explanations). */
export const REMOVED_SET_AND_QUESTION_KEYS = ['sourceId', 'explanation'];
/** Where a paper's staged media lives: web/public/assets/exam/<form>/, referenced as "/assets/exam/<form>/...". */
export const EXAM_MEDIA_URL_PREFIX = '/assets/exam/';

/**
 * The id a paper gets after the rename.
 * @param {string} formId - the current id, e.g. "thaylong-2023-3", "thaylong-allnew-2" or "ets-full-1"
 * @returns {string} "2023-test-3", "allnew-test-2"; any other id comes back unchanged ("ets-full-1")
 */
export function newFormIdFor(formId) {
  const match = COURSE_FORM_ID.exec(formId);
  if (!match) return formId;
  const [, yearOrSeries, testNumber] = match;
  return `${yearOrSeries}-test-${testNumber}`;
}

/**
 * A paper with its new id, set ids, question ids and media folder, without the source fields.
 * @param {{ form: string, sets: object[] }} form - one content/exam/<form>.json
 * @returns {{ oldFormId: string, newFormId: string, form: object }} the cleaned paper; the input is not changed
 */
export function renamedExamForm(form) {
  const oldFormId = form.form;
  const newFormId = newFormIdFor(oldFormId);
  const header = withoutKeys({ ...form, form: newFormId }, REMOVED_FORM_KEYS);
  const sets = form.sets.map((set) => renamedSet(set, oldFormId, newFormId));
  return { oldFormId, newFormId, form: { ...header, sets } };
}

/**
 * One set with the new ids and media folder, without the removed keys.
 * @param {object} set - a set of the paper, with `questions`
 * @param {string} oldFormId - e.g. "thaylong-2023-3"
 * @param {string} newFormId - e.g. "2023-test-3"
 * @returns {object} the renamed set
 */
function renamedSet(set, oldFormId, newFormId) {
  const movedSet = withMediaFolder(set, oldFormId, newFormId);
  const questions = movedSet.questions.map((question) =>
    withoutKeys({ ...question, id: questionIdFor(question.id, oldFormId, newFormId) }, REMOVED_SET_AND_QUESTION_KEYS),
  );
  return withoutKeys({ ...movedSet, id: setIdFor(newFormId, set), questions }, REMOVED_SET_AND_QUESTION_KEYS);
}

/**
 * A question id under the new paper id.
 * @param {string} questionId - e.g. "thaylong-2023-3-q32"
 * @param {string} oldFormId - e.g. "thaylong-2023-3"
 * @param {string} newFormId - e.g. "2023-test-3"
 * @returns {string} e.g. "2023-test-3-q32"
 * @throws {Error} when the question id does not start with the paper id
 */
function questionIdFor(questionId, oldFormId, newFormId) {
  if (!questionId.startsWith(`${oldFormId}-`)) throw new Error(`${questionId} không thuộc đề ${oldFormId}`);
  return `${newFormId}${questionId.slice(oldFormId.length)}`;
}

/**
 * Every "/assets/exam/<old>/..." string inside a value moved to "/assets/exam/<new>/...".
 * @param {unknown} value - a set, a question, a passage, an array or a string
 * @param {string} oldFormId - the media folder today
 * @param {string} newFormId - the media folder after the rename
 * @returns {unknown} a copy with the media references rewritten
 */
function withMediaFolder(value, oldFormId, newFormId) {
  const oldPrefix = `${EXAM_MEDIA_URL_PREFIX}${oldFormId}/`;
  if (typeof value === 'string') {
    return value.startsWith(oldPrefix)
      ? `${EXAM_MEDIA_URL_PREFIX}${newFormId}/${value.slice(oldPrefix.length)}`
      : value;
  }
  if (Array.isArray(value)) return value.map((entry) => withMediaFolder(entry, oldFormId, newFormId));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, withMediaFolder(entry, oldFormId, newFormId)]),
    );
  }
  return value;
}

/**
 * A copy of an object without some keys.
 * @param {object} value - any plain object
 * @param {string[]} keys - the keys to leave out
 * @returns {object} the copy, other keys in their original order
 */
function withoutKeys(value, keys) {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
}
