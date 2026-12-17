// Metadata of every lesson (no content), enough to build the navigation tree.

export async function getDays({ contentRepository }) {
  return contentRepository.listDays();
}
