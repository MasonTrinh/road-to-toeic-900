// Metadata of every lesson (no content), enough to build the navigation tree.

export async function listAllDays({ contentRepository }) {
  return contentRepository.listDayDocuments();
}
