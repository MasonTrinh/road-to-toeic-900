// Every full test paper. Only web builds from before listExamSummaries.js ask for it.

/**
 * Every full test paper.
 * @param {Dependencies} dependencies - uses contentRepository
 * @returns {Promise<object[]>} one paper per form
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function listAllExams({ contentRepository }) {
  return contentRepository.listExamDocuments();
}
