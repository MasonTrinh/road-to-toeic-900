import assert from 'node:assert/strict';
import { questionGroups, groupFigures, questionRange } from '../web/features/questions/groups.js';
import { formQuestions, tapeOf } from '../web/features/exam/buildExam.js';
import { passageDocuments } from '../web/features/exercises/documents.js';

const questions = ['a', 'a', 'b', 'b', 'b', 'a', null, null].map((audio, i) =>
  ({ audio, id: 'q' + i, no: 32 + i, part: 3 }));
const groups = questionGroups(questions);
assert.deepEqual(groups.map(questionRange), ['32–33', '34–36', 37, 38, 39]);
assert.deepEqual(groups.flatMap(g => g.questions), questions);
assert.deepEqual(tapeOf(questions).map(t => [t.from, t.to]), [[0, 1], [2, 4], [5, 5]]);
assert.equal(questionGroups([questions[0], { ...questions[1], part: 4 }]).length, 2);
const repeated = [{ id: 'one', audio: 'same' }, { id: 'two', audio: 'same' }];
assert.equal(questionGroups(repeated, 1).length, 2);
assert.equal(questionGroups(repeated, 3).length, 1);
assert.equal(questionGroups(repeated, 3, true).length, 2);
const reading = ['mail', 'mail', 'invoice', 'invoice', 'mail'].map((text, no) =>
  ({ id: 'r' + no, no, passage: { text } }));
assert.deepEqual(questionGroups(reading, 7).map(questionRange), ['0–1', '2–3', 4]);
assert.equal(questionGroups([{ ...reading[0], groupId: 'a' }, { ...reading[1], groupId: 'b' }], 6).length, 2);
const table = { type: 'table', rows: [{ cells: ['1', '2'] }] };
assert.deepEqual(groupFigures([{}, { image: 'chart' }, { graphic: 'chart', graphicTable: table }]),
  [{ src: 'chart', table }]);
const paper = formQuestions({ sets: ['x', 'y'].map(id => ({
  id, audio: 'track', questions: [{ id, part: 4, options: { B: 'b', A: 'a' } }],
})) });
assert.equal(tapeOf(paper).length, 2);
assert.deepEqual(paper[0].choices, ['A', 'B']);

const text = 'Mail\n———\nReceipt\nName | Qty\nPen | 2\n\nThank you';
const docs = passageDocuments({ text });
assert.equal(docs.length, 2);
assert.deepEqual(docs[1].blocks.map(b => b.type), ['paragraph', 'table', 'paragraph']);
assert.deepEqual(docs[1].blocks[1].rows[1].cells, ['Pen', '2']);
for (const text of ['A | B', 'A | B\n1 | 2 | 3', 'A | B\n1 | ']) {
  assert.equal(passageDocuments({ text })[0].blocks[0].text, text.trim());
}
assert.deepEqual(passageDocuments({ documents: docs, text: 'fallback' }), docs);
console.log('✓ audio groups, exam tape, shared figures and passage tables');
