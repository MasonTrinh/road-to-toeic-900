// Firestore progress shape ⇄ the app's flat store.
//   node scripts/test-progress-shape.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { allKeys, docsFor, planPush, stateFromDocs } from '../packages/shared/progress/shape.js';
import { setEntry } from '../web/features/progress/engine.js';
import { EMPTY, mergeDay } from '../packages/shared/progress/merge.js';

const T1 = '2026-09-04T10:00:00.000Z';
const T2 = '2026-09-04T11:00:00.000Z';
const T3 = '2026-09-04T12:00:00.000Z';

let s = { ...EMPTY, updatedAt: '' };
s = setEntry(s, 'vocab', 'd1-v01', 'known', T1);
s = setEntry(s, 'vocab', 'd1-v02', 'unknown', T1);
s = setEntry(s, 'vocab', 'd1-v03', null, T1);
s = setEntry(s, 'star', 'd1-v02', true, T2);
s = setEntry(s, 'star', 'd1-v04', false, T2);
s = setEntry(s, 'listen', 'd1-hw1-03', { picked: 'B', correct: false, tries: 2 }, T1);
s = setEntry(s, 'dictation', 'd1-p11-01', ['is typing', '', ''], T1);
s = setEntry(s, 'exams', T1, { id: T1, correct: 120, answers: [] }, T1);

// 1) Write everything, rebuild it identically, per-entry stamps included.
const docs = docsFor(s, allKeys(s));
const rows = { vocabulary: [], answers: [], dictation: [], exams: [] };
for (const d of docs) rows[d.collection].push({ id: d.id, ...d.data });
const back = stateFromDocs(rows);
for (const b of ['vocab', 'star', 'listen', 'dictation', 'exams']) assert.deepEqual(back[b], s[b], b);
assert.deepEqual(back.at, s.at, 'mốc từng mục khớp');

// 2) vocab + star of one word share ONE doc, each field with its own stamp; no doc stores a lesson.
const v2 = docs.find((d) => d.collection === 'vocabulary' && d.id === 'd1-v02').data;
assert.deepEqual(v2, { status: 'unknown', statusAt: T1, star: true, starAt: T2, updatedAt: T2 });
assert.equal(docs.some((d) => 'day' in d.data), false, 'không doc nào gắn với buổi');
assert.equal(docs.length, 4 + 1 + 1 + 1, '4 doc từ (vocab và star chung doc) + câu nghe + chép + lượt thi');

// 3) Only edited keys are written: one star click is one small doc.
const one = docsFor(setEntry(s, 'star', 'd1-v01', true, T3), ['star/d1-v01']);
assert.equal(one.length, 1);
assert.deepEqual(one[0].data, { star: true, starAt: T3, updatedAt: T3 });

// 4) Tombstones: unstar writes `star:false`, relearn writes `status:null`; the doc stays.
assert.equal(docsFor(setEntry(s, 'star', 'd1-v02', false, T3), ['star/d1-v02'])[0].data.star, false);
assert.equal(docsFor(setEntry(s, 'vocab', 'd1-v01', null, T3), ['vocab/d1-v01'])[0].data.status, null);

// 5) Nothing stored gives an empty store.
assert.deepEqual(stateFromDocs().vocab, {});

// 6) planPush: not on cloud → write; cloud newer → skip; device newer → write.
const remote = stateFromDocs({ vocabulary: [{ id: 'd1-v01', status: 'unknown', statusAt: T3, updatedAt: T3 }] });
assert.deepEqual(planPush(s, remote, ['vocab/d1-v01', 'vocab/d1-v02']), ['vocab/d1-v02']);
const older = stateFromDocs({ vocabulary: [{ id: 'd1-v01', status: 'unknown', statusAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' }] });
assert.deepEqual(planPush(s, older, ['vocab/d1-v01']), ['vocab/d1-v01']);

// 7) Merge ENTRY by entry: a newer whole-store stamp does not override an entry edited later elsewhere.
{
  const a = setEntry(setEntry({ ...EMPTY, updatedAt: '' }, 'star', 'w', true, T1), 'vocab', 'other', 'known', T3); // whole store = T3
  const b = setEntry({ ...EMPTY, updatedAt: '' }, 'star', 'w', false, T2);                                           // w edited later (T2 > T1)
  assert.equal(mergeDay(a, b).star.w, false);
  assert.equal(mergeDay(b, a).star.w, false);
  assert.equal(mergeDay(a, b).vocab.other, 'known');
}

// 8) Ids used as doc names must not contain "/" (it would change the path), in any content.
const bad = [];
if (!process.argv.includes('--code-only') && existsSync('content/library')) {
  for (const col of readdirSync('content/library')) {
    for (const f of readdirSync(`content/library/${col}`)) {
      const { items } = JSON.parse(readFileSync(`content/library/${col}/${f}`, 'utf8'));
      for (const item of items) {
        for (const id of [item.id, ...(item.questions || []).map((q) => q.id)]) {
          if (!id || id.includes('/') || id === '.' || id === '..' || id.length > 400) bad.push(`${col}/${f}: ${id}`);
        }
      }
    }
  }
}
assert.deepEqual(bad, [], 'id không dùng được làm tên doc');

console.log('✓ hình dạng tiến độ: ghi/đọc khớp, doc không gắn buổi, chỉ ghi phần sửa, bia mộ, gộp theo từng mục, id hợp lệ');
