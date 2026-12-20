// Renaming an exam paper (scripts/commands/rename-exam-forms/rename.mjs): new ids, set ids, media folder, no source fields.
//   node scripts/test-exam-form-rename.mjs
import assert from 'node:assert/strict';
import { newFormIdFor, renamedExamForm } from './commands/rename-exam-forms/rename.mjs';

assert.equal(newFormIdFor('thaylong-2023-3'), '2023-test-3', 'local id: year and test number');
assert.equal(newFormIdFor('thaylong-2023-test-3'), '2023-test-3', 'production id maps to the same paper');
assert.equal(newFormIdFor('thaylong-actual-4'), 'actual-test-4', 'a series without a year keeps its series');
assert.equal(newFormIdFor('thaylong-allnew-2'), 'allnew-test-2', 'allnew series');
assert.equal(newFormIdFor('ets-full-1'), 'ets-full-1', 'other papers keep their id');
assert.equal(newFormIdFor('2023-test-3'), '2023-test-3', 'a renamed id stays (running twice changes nothing)');
console.log('✓ id đề mới: <năm>-test-<n>, actual-test-<n>, allnew-test-<n>; đề khác giữ id');

const original = {
  collection: 'exam',
  form: 'thaylong-2023-3',
  no: 34,
  title: 'Test 34',
  year: 2023,
  source: 'course',
  note: 'imported',
  sourceUrl: 'https://example.invalid/x',
  sourceExamId: 'abc',
  schemaVersion: 2,
  sets: [
    {
      id: 'thaylong-2023-3-p1-1',
      part: 1,
      questions: [
        {
          id: 'thaylong-2023-3-q1',
          no: 1,
          part: 1,
          answer: 'A',
          sourceId: 'q',
          image: '/assets/exam/thaylong-2023-3/image/a.webp',
        },
      ],
    },
    {
      id: 'thaylong-2023-3-p3-32',
      part: 3,
      audio: '/assets/exam/thaylong-2023-3/audio/b.mp3',
      explanation: 'why',
      questions: [32, 33, 34].map((no) => ({
        id: `thaylong-2023-3-q${no}`,
        no,
        part: 3,
        answer: 'B',
        explanation: 'why',
      })),
    },
    {
      id: 'thaylong-2023-3-p7-147',
      part: 7,
      passage: {
        text: null,
        images: ['/assets/exam/thaylong-2023-3/image/c.webp', 'https://cdn.invalid/exam/other/d.webp'],
      },
      questions: [{ id: 'thaylong-2023-3-q147', no: 147, part: 7, answer: 'C' }],
    },
  ],
};
const snapshot = JSON.stringify(original);
const { oldFormId, newFormId, form } = renamedExamForm(original);

assert.equal(JSON.stringify(original), snapshot, 'the input paper is not changed');
assert.equal(oldFormId, 'thaylong-2023-3');
assert.equal(newFormId, '2023-test-3');
assert.deepEqual(
  Object.keys(form),
  ['collection', 'form', 'no', 'title', 'year', 'schemaVersion', 'sets'],
  'source fields are gone, order kept',
);
assert.deepEqual(
  form.sets.map((set) => set.id),
  ['2023-test-3-p1-1', '2023-test-3-p3-32', '2023-test-3-p7-147'],
);
assert.deepEqual(
  form.sets.flatMap((set) => set.questions.map((question) => question.id)),
  ['2023-test-3-q1', '2023-test-3-q32', '2023-test-3-q33', '2023-test-3-q34', '2023-test-3-q147'],
);
assert.equal(
  form.sets[0].questions[0].image,
  '/assets/exam/2023-test-3/image/a.webp',
  'Part 1 photo moves with the folder',
);
assert.equal(form.sets[1].audio, '/assets/exam/2023-test-3/audio/b.mp3', 'talk audio moves with the folder');
assert.deepEqual(
  form.sets[2].passage.images,
  ['/assets/exam/2023-test-3/image/c.webp', 'https://cdn.invalid/exam/other/d.webp'],
  "only this paper's folder is rewritten",
);
assert.ok(
  !JSON.stringify(form).includes('explanation') && !JSON.stringify(form).includes('sourceId'),
  'no explanation or sourceId left',
);
console.log('✓ đổi đề: id bộ/câu, thư mục media, bỏ source/note/sourceUrl/sourceExamId/sourceId/explanation');

const wholePart = renamedExamForm({
  form: 'ets-full-1',
  sets: [
    {
      id: 'ets-full-1-p2',
      part: 2,
      questions: [7, 8].map((no) => ({ id: `ets-full-1-q${no}`, no, part: 2, answer: 'A' })),
    },
  ],
});
assert.equal(wholePart.form.sets[0].id, 'ets-full-1-p2-7', 'a whole-Part set gets the number of its first question');
assert.equal(JSON.stringify(renamedExamForm(form).form), JSON.stringify(form), 'renaming twice changes nothing');
assert.throws(
  () =>
    renamedExamForm({
      form: 'thaylong-2020-1',
      sets: [{ part: 5, questions: [{ id: 'other-q101', no: 101, part: 5 }] }],
    }),
  /không thuộc đề/,
);
console.log('✓ bộ gộp cả Part có số câu đầu; chạy lại không đổi gì; câu lạc đề bị từ chối');
