// Which neighbouring questions of a set share one recording or passage. No React, no imports.

const TALK_PARTS = [3, 4]; // grouped by their recording; the other Parts by their passage

/**
 * Only adjacent questions of the same set are grouped. A file reused later in the lesson is a separate playback.
 * Sets are matched by Part and audio URL or passage.
 * @param {object[]} questions - in the order shown
 * @param {number} [part] - the Part of questions that do not carry their own
 * @param {boolean} [single] - true puts every question in a group of its own
 * @returns {{id: string, from: number, to: number, src: ?string, seconds: number, questions: object[]}[]} the groups;
 *   `from` and `to` are positions in `questions`
 */
export function questionGroups(questions, part, single = false) {
  const groups = [];
  let previousKey;
  questions.forEach((question, index) => {
    const current = groups.at(-1);
    const section = question.part ?? part;
    const source = TALK_PARTS.includes(section) ? question.audio : question.passage;
    const key = !single && source && JSON.stringify([section, source]);
    if (key && key === previousKey) {
      current.to = index;
      current.questions.push(question);
    } else {
      groups.push({
        id: question.id,
        from: index,
        to: index,
        src: question.audio,
        seconds: question.audioSeconds || 0,
        questions: [question],
      });
    }
    previousKey = key;
  });
  return groups;
}
