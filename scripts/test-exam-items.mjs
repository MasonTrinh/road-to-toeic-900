// An exam paper as library items (scripts/lib/examItems.mjs): what push-exam writes and what it may delete.
//   node scripts/test-exam-items.mjs
import assert from 'node:assert/strict';
import { buildDayFiles } from './lib/content.mjs';
import {
  EXAM_ITEM_FIELD,
  examDocumentsOf,
  isItemOfForm,
  manifestItemPaths,
  staleExamItemPaths,
} from './lib/examItems.mjs';

const question = (no, part) => ({ id: `2023-test-3-q${no}`, no, part, answer: 'A' });
const paper = (sets) => ({
  collection: 'exam',
  form: '2023-test-3',
  no: 34,
  title: 'Test 34',
  year: 2023,
  schemaVersion: 2,
  sets,
});
const sets = [
  { id: '2023-test-3-p1-1', part: 1, questions: [question(1, 1)] },
  {
    id: '2023-test-3-p3-32',
    part: 3,
    audio: '/assets/exam/2023-test-3/audio/a.mp3',
    questions: [32, 33, 34].map((no) => question(no, 3)),
  },
  { id: '2023-test-3-p5-101', part: 5, questions: [question(101, 5)] },
  {
    id: '2023-test-3-p7-147',
    part: 7,
    passage: { text: 'Notice', images: [] },
    questions: [147, 148].map((no) => question(no, 7)),
  },
];
const form = paper(sets);
const { items, manifest, bundle } = examDocumentsOf(form);

assert.deepEqual(
  items.map((entry) => entry.path),
  [
    'listening/2023-test-3-p1-1',
    'listening/2023-test-3-p3-32',
    'exercises/2023-test-3-p5-101',
    'exercises/2023-test-3-p7-147',
  ],
  'Parts 1-4 go to listening, 5-7 to exercises',
);
for (const { item } of items) {
  assert.equal(item[EXAM_ITEM_FIELD], '2023-test-3', 'each item says which paper it belongs to');
  assert.ok(!('day' in item), 'an exam item has no day');
}
assert.deepEqual(items[1].item.questions, sets[1].questions, 'the set is stored whole, questions included');
assert.deepEqual(
  manifest.sections,
  {
    listening: { items: ['2023-test-3-p1-1', '2023-test-3-p3-32'] },
    exercises: { items: ['2023-test-3-p5-101', '2023-test-3-p7-147'] },
  },
  'manifest lists sets in paper order',
);
assert.equal(manifest.form, '2023-test-3');
assert.equal(bundle, form, 'the bundle is the paper as the app reads it today');
assert.ok(!JSON.stringify(bundle).includes(`"${EXAM_ITEM_FIELD}":`), 'the bundle does not carry the item marker');
console.log('✓ đề → item listening/exercises có trường exam, không có day; manifest theo thứ tự; bundle giữ nguyên');

assert.equal(
  examDocumentsOf(paper(sets)).manifest.sourceHash,
  manifest.sourceHash,
  'same paper, same hash: push skips it',
);
const changed = paper([...sets.slice(0, 3), { ...sets[3], passage: { text: 'Notice (fixed)', images: [] } }]);
assert.notEqual(
  examDocumentsOf(changed).manifest.sourceHash,
  manifest.sourceHash,
  'any change in the paper changes the hash',
);
assert.throws(
  () => examDocumentsOf(paper([{ ...sets[0], id: '2023-test-3-p1' }])),
  /phải có id "2023-test-3-p1-1"/,
  'a set id outside the rule is refused',
);
assert.throws(() => examDocumentsOf(paper([sets[0], sets[0]])), /hai lần/, 'a set listed twice is refused');
console.log('✓ hash đổi khi đề đổi; id bộ sai quy tắc hoặc trùng bị từ chối');

const previous = {
  form: '2023-test-3',
  sections: {
    listening: { items: ['2023-test-3-p1-1', '2023-test-3-p3-32', 'd1-p11'] },
    exercises: { items: ['2023-test-3-p5-101', '2023-test-3-p5-102', '2023-test-30-p5-101', '2023-test-3-p7-147'] },
    vocabulary: { items: ['2023-test-3-p9-1'] },
  },
};
assert.deepEqual(
  staleExamItemPaths(previous, manifest),
  ['exercises/2023-test-3-p5-102'],
  "only this paper's dropped sets are deleted, never a lesson item or another paper",
);
assert.deepEqual(staleExamItemPaths(null, manifest), [], 'first push deletes nothing');
assert.deepEqual(manifestItemPaths(manifest).length, items.length);
assert.equal(isItemOfForm('listening/d1-p11', '2023-test-3'), false, 'lesson item');
assert.equal(isItemOfForm('exercises/2023-test-30-p5-101', '2023-test-3'), false, 'paper 30 is not paper 3');
assert.equal(isItemOfForm('exam/2023-test-3-p1-1', '2023-test-3'), false, 'only listening and exercises');
console.log('✓ chỉ xoá bộ của chính đề đó mà manifest mới bỏ; item bài học và đề khác không bao giờ bị xoá');

const library = new Map([
  [
    'listening',
    new Map([
      ['d1-p11', { item: { id: 'd1-p11', part: 2, questions: [] } }],
      ['2023-test-3-p3-32', { item: items[1].item }],
    ]),
  ],
]);
const lesson = (ids) => ({ slug: 'day-1', no: 1, sections: { listening: { items: ids } } });
assert.deepEqual(
  buildDayFiles(library, lesson(['d1-p11'])).listening.items.map((set) => set.id),
  ['d1-p11'],
  'a lesson item still builds',
);
assert.throws(
  () => buildDayFiles(library, lesson(['d1-p11', '2023-test-3-p3-32'])),
  /câu của đề 2023-test-3/,
  'a lesson that lists an exam set is refused',
);
console.log('✓ bài học liệt kê bộ câu của đề thì build/validate/push-content dừng');
