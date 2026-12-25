// The exam room's list (packages/shared/exam/paper.js): which papers show, their order, counts and times.
//   npm run test:exam-summary
import assert from 'node:assert/strict';
import { usablePaperSummaries } from '../packages/shared/exam/paper.js';
import { buildPaper } from '../web/features/exam/rules/buildExam.js';

const question = (no, part, more) => ({ id: `q${no}`, no, part, answer: 'A', ...more });
const paper = (form, no) => ({
  form,
  no,
  year: 2024,
  schemaVersion: 2,
  sets: [
    { id: 'p1', questions: [question(1, 1, { audio: 'one.mp3', audioSeconds: 10.4 })] },
    // One recording for three questions: its time counts once.
    { id: 'p3', audio: 'talk.mp3', audioSeconds: 30.2, questions: [32, 33, 34].map((n) => question(n, 3)) },
    { id: 'p5', questions: [question(101, 5), question(102, 5)] },
  ],
});
const oldShape = { ...paper('old', 1), schemaVersion: 1 };
const noAnswer = { ...paper('no-answer', 2), sets: [{ id: 'x', questions: [{ id: 'x', no: 1, part: 1 }] }] };

const forms = [paper('b', 4), oldShape, noAnswer, paper('a', 3)];
const list = usablePaperSummaries(forms);

assert.deepEqual(
  list.map((item) => item.id),
  ['a', 'b'],
);
console.log('✓ only usable papers, by test number');

const [first] = list;
assert.deepEqual([first.title, first.year, first.total], ['Test 3', 2024, 6]);
assert.deepEqual(
  first.parts.map((part) => [part.part, part.count, part.seconds]),
  [
    [1, 1, 11],
    [3, 3, 31],
    [5, 2, 90],
  ],
);
assert.equal(first.seconds, 41 + 90, 'listening is rounded up once for the whole section');
console.log('✓ counts and times: a recording counts once, reading is 45 s a question');

for (const only of [null, 1, 3, 5]) {
  const run = buildPaper(forms[3], only);
  const shown = only ? first.parts.find((part) => part.part === only) : first;
  assert.deepEqual([shown.seconds, shown.count ?? shown.total], [run.seconds, run.total]);
}
console.log('✓ the list shows the same time and count as the run it starts');

assert.ok(!/answer|stem|options|audio|passage|script/.test(JSON.stringify(list)));
console.log('✓ no question, answer or media in the list');
