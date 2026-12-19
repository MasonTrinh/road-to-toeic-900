// Every full test paper, for the exam room's list.

/**
 * Every full test paper, for the exam room's list.
 * @param {Dependencies} dependencies - uses contentRepository
 * @returns {Promise<object[]>} one paper per form
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function listAllExams({ contentRepository }) {
  return contentRepository.listExamDocuments();
}
