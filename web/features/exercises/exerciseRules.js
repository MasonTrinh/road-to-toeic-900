// Exercise rules, outside the screens because the list and the set screen both need them.

/** A set whose questions have no options is answered by writing (rewrite cards); otherwise the learner chooses. */
export const isRewriteSet = (set) => set.questions.every((question) => !question.options);
