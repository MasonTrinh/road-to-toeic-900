// The score of an attempt per section. No React; tested by: npm run test:share.

/**
 * Splits the answers by the section boundaries saved in the attempt.
 * @param {{answers: object[], sections?: {label: string, count: number}[], label: string, total: number}} attempt -
 *   as saved; an old one has no `sections`
 * @returns {{label: string, count: number, correct: number, answers: object[], from: number}[]} in test order; `from` is
 *   the index of its first answer
 */
export function sectionScores(attempt) {
  const sections = attempt.sections ?? [{ label: attempt.label, count: attempt.total }];
  let start = 0;
  return sections.map((section) => {
    const from = start;
    const answers = attempt.answers.slice(from, from + section.count);
    start += section.count;
    return { ...section, answers, from, correct: answers.filter((answer) => answer.picked === answer.answer).length };
  });
}
