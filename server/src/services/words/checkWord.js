// Is this word saved already. Answers before any Gemini call.

export async function checkWord({ wordRepository }, uid, id) {
  return { already: await wordRepository.isSaved(uid, id), id };
}
