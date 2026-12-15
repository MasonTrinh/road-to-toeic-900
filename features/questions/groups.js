// Only adjacent questions of the same set are grouped. A file reused later in the
// lesson is a separate playback. Old data without groupId is matched by URL.
export function questionGroups(questions, part, single = false) {
  const groups = [];
  let previousKey;
  questions.forEach((question, index) => {
    const current = groups.at(-1);
    const section = question.part ?? part;
    const source = [3, 4].includes(section) ? question.audio : question.passage;
    const key = !single && source && JSON.stringify([section, question.groupId, source]);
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

export function questionRange({ questions }) {
  return questions.length === 1 ? questions[0].no : `${questions[0].no}–${questions.at(-1).no}`;
}

export function groupFigures(questions) {
  const figures = new Map();
  for (const q of questions) {
    const src = q.graphic || q.image;
    if (src && (!figures.has(src) || q.graphicTable)) {
      figures.set(src, { src, table: q.graphicTable });
    }
  }
  return [...figures.values()];
}
