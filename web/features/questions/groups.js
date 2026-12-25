export { questionGroups } from '@road-to-toeic/shared/exam/questionGroups.js';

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
