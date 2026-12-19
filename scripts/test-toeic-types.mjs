// TOEIC constants match the real test.
//   npm run test:toeic-types
import assert from 'node:assert/strict';
import {
  PART_NUMBERS, TOEIC_PARTS, TOEIC_SECTIONS, TOTAL_QUESTIONS,
  getPart, partOfQuestionNumber, partsOfSection,
} from '../web/shared/constants/toeic/index.js';
import { PARTS } from '../web/features/exam/rules/parts.js';

// 1. Real test structure: 200 = 100 listening + 100 reading, counts and number ranges agree.
assert.deepEqual(PART_NUMBERS, [1, 2, 3, 4, 5, 6, 7]);
assert.equal(PART_NUMBERS.reduce((n, p) => n + TOEIC_PARTS[p].questions, 0), TOTAL_QUESTIONS);
for (const section of Object.values(TOEIC_SECTIONS)) {
  assert.equal(partsOfSection(section.key).reduce((n, p) => n + TOEIC_PARTS[p].questions, 0), section.questions, section.key);
}
let next = 1;
for (const p of PART_NUMBERS) {
  const [from, to] = TOEIC_PARTS[p].numbers;
  assert.equal(from, next, `Part ${p} bắt đầu đúng sau Part ${p - 1}`);
  assert.equal(to - from + 1, TOEIC_PARTS[p].questions, `Part ${p} đủ số câu`);
  next = to + 1;
}
assert.equal(next - 1, TOTAL_QUESTIONS);
console.log('✓ 7 Part, 100 nghe + 100 đọc, số câu liên tục 1–200');

// 2. Groups: Parts 3/4/6 divide correctly, Part 7's three blocks add up to 54.
for (const p of [3, 4, 6]) {
  const g = TOEIC_PARTS[p].groups;
  assert.equal(g.count * g.size, TOEIC_PARTS[p].questions, `Part ${p}`);
}
assert.equal(TOEIC_PARTS[7].structure.reduce((n, b) => n + b.questions, 0), 54);
assert.deepEqual(TOEIC_PARTS[2].choices, ['A', 'B', 'C']);
assert.ok(TOEIC_PARTS[1].display.optionsPrinted === false && TOEIC_PARTS[2].display.optionsPrinted === false);
assert.ok([3, 4, 5, 6, 7].every((p) => TOEIC_PARTS[p].display.optionsPrinted));
console.log('✓ nhóm câu Part 3/4/6/7 và số phương án đúng định dạng đề');

// 3. The exam room uses these same constants.
assert.deepEqual(PARTS.map((p) => [p.part, p.questions]), PART_NUMBERS.map((p) => [p, TOEIC_PARTS[p].questions]));
assert.equal(partOfQuestionNumber(7), 2);
assert.equal(partOfQuestionNumber(101), 5);
assert.equal(partOfQuestionNumber(201), null);
assert.equal(getPart(8), null);
console.log('✓ phòng thi lấy cấu trúc từ shared/constants/toeic');
