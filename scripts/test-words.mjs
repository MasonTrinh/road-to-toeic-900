// "My words" rules: what can be looked up, ids, context sentence, lossless Firestore round trip.
//   node scripts/test-words.mjs
import assert from 'node:assert/strict';
import { lookupText, sentenceAround, wordId } from '../features/words/words.js';
import { allKeys, docsFor, stateFromDocs } from '../services/progressShape.js';
import { setEntry } from '../features/progress/engine.js';
import { EMPTY, mergeDay } from '../features/progress/merge.js';
import { scoreOfProgress } from '../features/leaderboard/score.js';

assert.equal(lookupText('  reluctant, '), 'reluctant');
assert.equal(lookupText('carry\n out'), 'carry out');
assert.equal(lookupText('a'), '');
assert.equal(lookupText('one two three four five'), '');
assert.equal(lookupText('góc phòng'), '');
assert.equal(wordId('Carry out'), 'my-carry-out');
assert.equal(sentenceAround('He left. She was reluctant to go. Bye.', 'reluctant'), 'She was reluctant to go.');

const T1 = '2026-12-14T10:00:00.000Z';
const T2 = '2026-12-14T11:00:00.000Z';
let s = setEntry({ ...EMPTY, updatedAt: '' }, 'word', 'my-reluctant', { word: 'reluctant', createdAt: T1 }, T1);
s = setEntry(s, 'vocab', 'my-reluctant', 'known', T1);
const rows = { vocabulary: [], words: [] };
for (const d of docsFor(s, allKeys(s))) rows[d.collection].push({ id: d.id, ...d.data });
assert.equal(rows.words[0].word, 'reluctant', 'nội dung nằm ở collection words');
assert.equal(rows.words[0].deleted, false);
assert.equal(rows.vocabulary[0].status, 'known', 'trạng thái nhớ nằm ở vocabulary');
const back = stateFromDocs(rows);
assert.deepEqual(back.word, s.word);
assert.deepEqual(back.vocab, s.vocab);

const removed = setEntry(s, 'word', 'my-reluctant', null, T2);
assert.equal(mergeDay(s, removed).word['my-reluctant'], null, 'xoá thắng bản cũ hơn');
const [gone] = docsFor(removed, ['word/my-reluctant']);
assert.equal(gone.data.deleted, true);
assert.equal(stateFromDocs({ words: [{ id: gone.id, ...gone.data }] }).word['my-reluctant'], null, 'đọc lại bia mộ');
assert.equal(scoreOfProgress(s), 0, 'từ tự lưu không tính điểm');
console.log('✓ từ tự lưu: chọn chữ, id, câu ngữ cảnh, đồng bộ, không tính điểm');

// Saving through the API: the REST field encoding the extension route writes.
import { toFields } from '../services/savedWordService.js';
assert.deepEqual(
  toFields({ word: 'reluctant', deleted: false, ipa: { uk: '/a/' }, voice: {} }),
  { word: { stringValue: 'reluctant' }, deleted: { booleanValue: false }, ipa: { mapValue: { fields: { uk: { stringValue: '/a/' } } } }, voice: { mapValue: { fields: {} } } },
);
