// Every full test paper, for the exam room's list.

export async function listAllExams({ contentRepository }) {
  return contentRepository.listExamDocuments();
}
