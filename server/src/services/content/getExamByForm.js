// One full test paper by its form id (for example "ets-1"); 404 when no paper has that form.

import { httpError } from '../../utils/httpError.js';

export async function getExamByForm({ contentRepository }, form) {
  const exam = await contentRepository.readExamDocument(form);
  if (!exam) throw httpError(404, 'No such test.');
  return exam;
}
