// Full test papers: all of them, or one by form id.

import { httpError } from '../../utils/httpError.js';

export async function getExams({ contentRepository }) {
  return contentRepository.listExams();
}

export async function getExam({ contentRepository }, form) {
  const exam = await contentRepository.exam(form);
  if (!exam) throw httpError(404, 'No such test.');
  return exam;
}
