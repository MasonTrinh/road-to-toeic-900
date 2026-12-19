// One full test paper by its form id (for example "ets-1"); 404 when no paper has that form.

import { httpError } from '../../utils/httpError.js';

/**
 * One full test paper by its form id.
 * @param {Dependencies} dependencies - uses contentRepository
 * @param {string} form - e.g. "ets-1"
 * @returns {Promise<object>} the paper; 404 "No such test."
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function getExamByForm({ contentRepository }, form) {
  const exam = await contentRepository.readExamDocument(form);
  if (!exam) throw httpError(404, 'No such test.');
  return exam;
}
