// An export of one paper must never replace a different paper (import-exam-thaylong.mjs).
//   node scripts/test-exam-paper-identity.mjs
import assert from 'node:assert/strict';
import { isSamePaper } from './lib/exam-paper-identity.mjs';

const paper = (answers, stems = []) => ({
  sets: [{ questions: answers.map((answer, index) => ({ no: index + 1, answer, stem: stems[index] })) }],
});

const test3 = paper(['A', 'B', 'C'], [undefined, 'Where is the report?', 'Who called?']);
const rerunOfTest3 = paper(['A', 'B', 'C'], [undefined, 'Where is the report?', 'Who called?']);
const test8 = paper(['A', 'B', 'C'], [undefined, 'When does the store open?', 'Who called?']);
const test8WithSameStems = paper(['D', 'B', 'C'], [undefined, 'Where is the report?', 'Who called?']);

assert.equal(isSamePaper(test3, rerunOfTest3), true, 'rerun of the same paper passes');
assert.equal(isSamePaper(test3, test8), false, 'a different 2026 paper is refused (different stems)');
assert.equal(isSamePaper(test3, test8WithSameStems), false, 'same stems with a different answer is refused');
assert.equal(isSamePaper(test3, paper(['A', 'B'])), false, 'different question count is refused');
assert.equal(isSamePaper({ sets: [] }, { sets: [] }), false, 'empty papers are never the same');
console.log('✓ exam paper identity: same paper passes, a different paper is refused');
