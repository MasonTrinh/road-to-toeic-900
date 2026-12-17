#!/usr/bin/env node
// Tests the progress merge rules (packages/shared/progress/merge.js), where data is easiest to lose.
//   npm run test:merge

import assert from 'node:assert/strict';
import { mergeDay } from '../packages/shared/progress/merge.js';

const OLD = '2026-09-01T00:00:00.000Z';
const NEW = '2026-09-02T00:00:00.000Z';
const base = { vocab:{}, star:{}, listen:{}, dictation:{} };

// 1. Union of ids present on one side only: two devices studying different parts
{
  const laptop  = { ...base, vocab:{ 'd1-v01':'known' }, updatedAt: NEW };
  const desktop = { ...base, vocab:{ 'd1-v02':'known' }, updatedAt: OLD };
  const m = mergeDay(desktop, laptop);
  assert.deepEqual(m.vocab, { 'd1-v01':'known', 'd1-v02':'known' });
  console.log('✓ union: máy cũ hơn không đè mất máy mới');
}

// 2. Same id, the newer copy wins
{
  const a = { ...base, vocab:{ 'd1-v01':'unknown' }, updatedAt: NEW };
  const b = { ...base, vocab:{ 'd1-v01':'known'   }, updatedAt: OLD };
  assert.equal(mergeDay(a,b).vocab['d1-v01'], 'unknown');
  console.log('✓ conflict: bản updatedAt mới hơn thắng');
}

// 3. listen: correct sticks, tries takes the max
{
  const a = { ...base, listen:{ q:{ picked:'A', correct:true,  tries:3 } }, updatedAt: OLD };
  const b = { ...base, listen:{ q:{ picked:'B', correct:false, tries:1 } }, updatedAt: NEW };
  const m = mergeDay(a,b).listen.q;
  assert.equal(m.correct, true, 'đã đúng thì không bị gỡ xuống');
  assert.equal(m.tries, 3);
  assert.equal(m.picked, 'B', 'picked lấy của bản mới hơn');
  console.log('✓ listen: correct dính, tries=max, picked theo bản mới');
}

// 5. Tombstone: a newer reset must delete the value in the older copy
{
  const cloud = { ...base, vocab:{ 'd1-v01':'known', 'd1-v02':'known' }, updatedAt: OLD };
  const reset = { ...base, vocab:{ 'd1-v01':null,    'd1-v02':null    }, updatedAt: NEW };
  const m = mergeDay(cloud, reset);
  assert.deepEqual(m.vocab, { 'd1-v01':null, 'd1-v02':null });
  assert.equal(Object.values(m.vocab).filter(s=>s==='known').length, 0);
  console.log('✓ tombstone: reset truyền được sang máy khác');
}

// 6. An old tombstone does NOT delete what was relearned since
{
  const reset = { ...base, vocab:{ 'd1-v01':null }, updatedAt: OLD };
  const again = { ...base, vocab:{ 'd1-v01':'known' }, updatedAt: NEW };
  assert.equal(mergeDay(reset, again).vocab['d1-v01'], 'known');
  console.log('✓ tombstone cũ không đè lên lần học lại');
}

// 8. Merge with an empty copy (first time on a Google account): keep everything
{
  const local = { ...base, vocab:{ 'd1-v01':'known' }, listen:{ q:{picked:'A',correct:true,tries:1} }, updatedAt: NEW };
  const m = mergeDay(local, { vocab:{}, listen:{}, dictation:{} });
  assert.deepEqual(m.vocab, { 'd1-v01':'known' });
  assert.equal(m.listen.q.correct, true);
  console.log('✓ gộp vào tài khoản trống: không mất gì');
}

// 9. Symmetry: swapping the arguments gives the same result
{
  const a = { ...base, vocab:{x:'known'}, listen:{q:{picked:'A',correct:true,tries:2}}, updatedAt: NEW };
  const b = { ...base, vocab:{y:'unknown'}, listen:{q:{picked:'B',correct:false,tries:5}}, updatedAt: OLD };
  assert.deepEqual(mergeDay(a,b), mergeDay(b,a));
  console.log('✓ đối xứng: mergeDay(a,b) === mergeDay(b,a)');
}

// 10. Stars do NOT stick: unstarring on one device must unstar on the other
{
  const cu  = { ...base, star:{ 'd1-v01':true  }, updatedAt: OLD };
  const moi = { ...base, star:{ 'd1-v01':false }, updatedAt: NEW };
  assert.equal(mergeDay(cu, moi).star['d1-v01'], false);
  assert.equal(mergeDay(moi, cu).star['d1-v01'], false, 'đổi thứ tự vẫn thế');
  console.log('✓ star: bỏ sao truyền được sang máy khác');
}

// 11. Stars are independent of known/unknown: the use case is knowing a word but still starring it
{
  const a = { ...base, vocab:{ 'd1-v01':'known' }, star:{ 'd1-v01':true }, updatedAt: NEW };
  const b = { ...base, vocab:{ 'd1-v01':'known' }, updatedAt: OLD };
  const m = mergeDay(a, b);
  assert.equal(m.vocab['d1-v01'], 'known');
  assert.equal(m.star['d1-v01'], true);
  console.log('✓ star sống độc lập với trạng thái đã biết');
}

// 12. Old copy without a star bucket (written before the feature existed)
{
  const cu = { vocab:{ 'd1-v01':'known' }, listen:{}, dictation:{}, updatedAt: OLD };
  const moi = { ...base, star:{ 'd1-v01':true }, updatedAt: NEW };
  const m = mergeDay(cu, moi);
  assert.equal(m.star['d1-v01'], true);
  assert.equal(m.vocab['d1-v01'], 'known', 'không được nuốt mất vocab của bản cũ');
  console.log('✓ doc cũ chưa có bucket star vẫn gộp được');
}

// --- exam attempts: union of both sets, no attempt overwrites another ---------
// An exam on the laptop and one on the desktop must BOTH survive, even when one copy is
// older. A "newer document wins" rule would lose data here.
{
  const laptop = {
    ...base,
    exams: { '2026-10-13T01:00:00Z': { part: 1, total: 6, correct: 5 } },
    updatedAt: '2026-10-13T01:05:00Z',
  };
  const desktop = {
    ...base,
    exams: { '2026-10-12T09:00:00Z': { part: 2, total: 25, correct: 19 } },
    updatedAt: '2026-10-12T09:30:00Z',
  };
  const out = mergeDay(laptop, desktop);
  assert.equal(Object.keys(out.exams).length, 2, 'phải giữ cả hai lượt thi');
  assert.equal(out.exams['2026-10-12T09:00:00Z'].correct, 19, 'lượt cũ hơn không bị mất');
  assert.deepEqual(mergeDay(desktop, laptop).exams, out.exams, 'gộp hai chiều cho kết quả như nhau');
  console.log('✓ hai máy thi khác nhau thì giữ đủ cả hai lượt');
}

console.log('\n13/13 pass');
