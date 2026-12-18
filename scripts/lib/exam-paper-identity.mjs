// Whether two exam papers hold the same questions. Used by import-exam-thaylong.mjs so an export of one
// paper can never replace a different paper's file. Compares question number, stem text and answer only.

/** → true when both papers have the same questions in the same order with the same stems and answers. */
export function isSamePaper(paperA, paperB) {
  const a = signature(paperA.sets);
  const b = signature(paperB.sets);
  return a.length > 0 && a.length === b.length && a.every((line, index) => line === b[index]);
}

function signature(sets) {
  return (sets || []).flatMap((set) => set.questions.map((q) => `${q.no}|${q.stem ?? ''}|${q.answer}`));
}
