#!/usr/bin/env node
// Tests how publishing clears the shared content cache (scripts/lib/contentCache.mjs).
//   npm run test:content-cache

import assert from 'node:assert/strict';
import { clearContentCache, contentCacheClientFromEnv, reportCacheClear } from './lib/contentCache.mjs';

const fakeClient = ({ fail = false } = {}) => {
  const deleted = [];
  const rounds = [];
  return { deleted, rounds, async del(...keys) { if (fail) throw new Error('quota'); rounds.push(keys.length); deleted.push(...keys); } };
};
const noWait = { sleep: async () => {} };

// 1. Publishing a lesson clears the lesson list, the Phase table, that lesson and its Phase index
{
  const client = fakeClient();
  const result = await clearContentCache(client, { slugs: ['day-1'], phases: [1] }, noWait);
  assert.deepEqual([...new Set(client.deleted)].sort(), ['content:day/day-1', 'content:days', 'content:index/1', 'content:phases']);
  assert.deepEqual(result, { status: 'cleared', count: 4 });
  console.log('✓ push bài: xóa days, phases, day/<slug>, index/<phase>');
}

// 2. Publishing an exam clears the exam list and that exam
{
  const client = fakeClient();
  await clearContentCache(client, { forms: ['ets-1'] }, noWait);
  assert.deepEqual([...new Set(client.deleted)].sort(), ['content:exam/ets-1', 'content:exams']);
  console.log('✓ push đề: xóa exams và exam/<form>');
}

// 3. No Redis settings: nothing to clear, not an error
{
  assert.equal(contentCacheClientFromEnv({}), null);
  assert.deepEqual(await clearContentCache(null, { slugs: ['day-1'] }), { status: 'skipped', count: 0 });
  console.log('✓ chưa cấu hình Redis: bỏ qua, không lỗi');
}

// 4. A failed clear is reported as a failure, never silent
{
  const result = await clearContentCache(fakeClient({ fail: true }), { slugs: ['day-1'] }, noWait);
  assert.equal(result.status, 'failed');
  assert.match(result.error, /quota/);
  console.log('✓ xóa lỗi: báo failed kèm lý do');
}

// 5. Nothing published, nothing to delete
{
  const client = fakeClient();
  assert.deepEqual(await clearContentCache(client, {}, noWait), { status: 'cleared', count: 0 });
  assert.equal(client.deleted.length, 0);
  console.log('✓ không có gì để xóa thì không gọi Redis');
}

// 6. A failed clear makes the publish command exit with a failure code (so it cannot pass unnoticed)
{
  const before = process.exitCode;
  const errors = [];
  const original = console.error;
  console.error = (...args) => errors.push(args.join(' '));
  reportCacheClear({ status: 'failed', count: 0, error: 'quota' });
  console.error = original;
  assert.equal(process.exitCode, 1);
  assert.match(errors[0], /KHÔNG xóa được cache Redis: quota/);
  process.exitCode = before;
  console.log('✓ xóa lỗi: in cảnh báo to và thoát mã khác 0');
}

// 7. The keys are deleted twice with a pause between: a server that was already reading Firestore
//    when the publish started cannot leave the old content in Redis for good
{
  const client = fakeClient();
  const waits = [];
  await clearContentCache(client, { forms: ['ets-1'] }, { sleep: async (ms) => { waits.push([ms, client.rounds.length]); } });
  assert.deepEqual(client.rounds, [2, 2]);
  assert.deepEqual(waits, [[5000, 1]]); // paused 5 s after exactly one delete
  console.log('✓ xóa hai lần, nghỉ 5 giây ở giữa');
}
