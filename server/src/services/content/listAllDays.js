// Metadata of every lesson (no content), enough to build the navigation tree.

/**
 * Metadata of every lesson (no content), enough to build the navigation tree.
 * @param {Dependencies} dependencies - uses contentRepository
 * @returns {Promise<object[]>} one `days/{slug}` document per lesson
 * @typedef {import('../../dependencies.js').Dependencies} Dependencies
 */
export async function listAllDays({ contentRepository }) {
  return contentRepository.listDayDocuments();
}
