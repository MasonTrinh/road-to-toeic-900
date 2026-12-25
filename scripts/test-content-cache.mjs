#!/usr/bin/env node
// Tests how publishing clears the shared content cache (scripts/lib/contentCache.mjs).
//   npm run test:content-cache

import assert from 'node:assert/strict';
import { clearAllContentCache, clearContentCache, contentCacheClientFromEnv, reportCacheClear } from './lib/contentCache.mjs';

const fakeClient = ({ fail = false } = {}) => {
  const deleted = [];
  const rounds = [];
  return { deleted, rounds, async del(...keys) { if (fail) throw new Error('quota'); rounds.push(keys.length); deleted.push(...keys); } };
};
const noWait = { sleep: async () => {} };

// 1. Publishing a lesson clears the lesson list and that lesson
{
  const client = fakeClient();
  const result = await clearContentCache(client, { slugs: ['day-1'] }, noWait);
  assert.deepEqual([...new Set(client.deleted)].sort(), ['content:day/day-1', 'content:days']);
  assert.deepEqual(result, { status: 'cleared', count: 2 });
  console.log('✓ push bài: xóa days và day/<slug>');
}

// 2. Publishing an exam clears the exam list and that exam
{
  const client = fakeClient();
  await clearContentCache(client, { forms: ['ets-1'] }, noWait);
  assert.deepEqual([...new Set(client.deleted)].sort(), ['content:exam-forms', 'content:exam-summaries', 'content:exam/ets-1', 'content:exams']);
  console.log('✓ push đề: xóa exams, exam-summaries, exam-forms và exam/<form>');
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
  assert.deepEqual(client.rounds, [4, 4]);
  assert.deepEqual(waits, [[5000, 1]]); // paused 5 s after exactly one delete
  console.log('✓ xóa hai lần, nghỉ 5 giây ở giữa');
}

// 8. A data command that changes Firestore directly clears EVERY content key (found with SCAN, in several rounds), and nothing else
{
  const store = new Set(['content:day/day-1', 'content:days', 'content:vocabulary/page/50/', 'content:vocabulary/ids/a,b', 'content:exams', 'other:keep']);
  let snapshot = [];
  const client = {
    async scan(cursor, { match }) {
      const prefix = match.slice(0, -1);
      // Like Redis SCAN: the keys present when the scan began are all returned, even if some are deleted meanwhile.
      if (cursor === '0') snapshot = [...store].filter((key) => key.startsWith(prefix));
      const matching = snapshot;
      const from = Number(cursor);
      const page = matching.slice(from, from + 2);
      return [from + 2 >= matching.length ? 0 : from + 2, page];
    },
    async del(...keys) { for (const key of keys) store.delete(key); },
  };
  const result = await clearAllContentCache(client, noWait);
  assert.deepEqual(result, { status: 'cleared', count: 5 });
  assert.deepEqual([...store], ['other:keep']);
  assert.deepEqual(await clearAllContentCache(null), { status: 'skipped', count: 0 });
  const failing = await clearAllContentCache({ async scan() { throw new Error('quota'); } }, noWait);
  assert.equal(failing.status, 'failed');
  console.log('✓ lệnh sửa dữ liệu: xóa mọi khóa content:*, giữ khóa khác; không có Redis thì bỏ qua');
}

// 9. Publishing lessons with `vocabulary: true` also clears every vocabulary page key, and only those
{
  const store = new Set(['content:day/day-1', 'content:days', 'content:vocabulary/page/50/', 'content:vocabulary/page/50/d1-v50', 'content:vocabulary/ids/a,b', 'content:vocabulary/text/run|runs', 'content:exams']);
  let snapshot = [];
  const client = {
    async scan(cursor, { match }) {
      const prefix = match.slice(0, -1);
      // Like Redis SCAN: the keys present when the scan began are all returned, even if some are deleted meanwhile.
      if (cursor === '0') snapshot = [...store].filter((key) => key.startsWith(prefix));
      const matching = snapshot;
      const from = Number(cursor);
      return [from + 2 >= matching.length ? 0 : from + 2, matching.slice(from, from + 2)];
    },
    async del(...keys) { for (const key of keys) store.delete(key); },
  };
  const result = await clearContentCache(client, { slugs: ['day-1'], vocabulary: true }, noWait);
  assert.deepEqual([...store], ['content:exams']);
  assert.deepEqual(result, { status: 'cleared', count: 6 });
  console.log('✓ push bài: xóa cả các khóa vocabulary/*, giữ exams');
}
