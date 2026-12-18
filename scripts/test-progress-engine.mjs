// Progress sync engine (features/progress/engine.js) against a fake in-memory "cloud":
// two devices, offline, conflicts, account switch.
//   node scripts/test-progress-engine.mjs
import assert from 'node:assert/strict';
import { EMPTY } from '../packages/shared/progress/merge.js';
import { EMPTY_META, flush, markDirty, setEntry, sync } from '../web/features/progress/engine.js';
import { docsFor, stateFromDocs } from '../packages/shared/progress/shape.js';
import { pullPages } from '../web/features/progress/pullPages.js';

/** Fake cloud: each write gets an increasing `syncedAt`, like server time. */
function fakeCloud() {
  const docs = new Map(); // "uid|collection/id" → data
  let clock = 0;
  let online = true;
  let pulled = 0;
  return {
    setOnline: (v) => { online = v; },
    get pulled() { return pulled; },
    size: (uid) => [...docs.keys()].filter((k) => k.startsWith(`${uid}|`)).length,
    api(uid) {
      return {
        async pull(cursor) {
          if (!online) throw new Error('offline');
          const rows = { vocabulary: [], answers: [], dictation: [], exams: [] };
          let max = cursor || 0;
          for (const [k, data] of docs) {
            if (!k.startsWith(`${uid}|`) || data.syncedAt <= (cursor || 0)) continue;
            const [collection, id] = k.slice(uid.length + 1).split('/');
            rows[collection].push({ id, ...data });
            max = Math.max(max, data.syncedAt);
            pulled += 1;
          }
          return { state: stateFromDocs(rows), cursor: max || cursor };
        },
        async push(state, keys) {
          if (!online) throw new Error('offline');
          for (const { collection, id, data } of docsFor(state, keys)) {
            const k = `${uid}|${collection}/${id}`;
            docs.set(k, { ...(docs.get(k) || {}), ...data, syncedAt: ++clock });
          }
        },
      };
    },
  };
}

/** A device: store + meta + the same operations as the app. */
function device(cloud, uid) {
  const d = { state: { ...EMPTY, updatedAt: '' }, meta: { ...EMPTY_META }, uid, t: 0 };
  d.set = (bucket, id, value, at) => {
    d.state = setEntry(d.state, bucket, id, value, at);
    d.meta = markDirty(d.meta, bucket, id);
  };
  d.sync = async () => { const r = await sync({ uid: d.uid, state: d.state, meta: d.meta, ...cloud.api(d.uid) }); d.state = r.state; d.meta = r.meta; return r; };
  d.flush = async () => { const r = await flush({ state: d.state, meta: d.meta, push: cloud.api(d.uid).push }); d.meta = r.meta; return r; };
  return d;
}
const T = (n) => `2026-12-0${n}T10:00:00.000Z`;

// 1) A guest studies then signs in: all local progress goes up; a second device gets it all.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u1');
  a.state = setEntry(setEntry(a.state, 'vocab', 'd1-v01', 'known', T(1)), 'star', 'd1-v01', true, T(1)); // done as a guest: not dirty
  a.state = setEntry(a.state, 'listen', 'd1-hw1-01', { picked: 'B', correct: true, tries: 1 }, T(1));
  await a.sync();
  assert.equal(cloud.size('u1'), 2, 'vocab+star chung một doc, câu nghe một doc');
  const b = device(cloud, 'u1');
  await b.sync();
  assert.equal(b.state.vocab['d1-v01'], 'known');
  assert.equal(b.state.star['d1-v01'], true);
  assert.equal(b.state.listen['d1-hw1-01'].correct, true);
  console.log('✓ khách đăng nhập: tiến độ ở máy lên tài khoản, máy khác kéo về đủ');
}

// 2) Two devices change different things → they converge, nothing is lost.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); const b = device(cloud, 'u');
  await a.sync(); await b.sync();
  a.set('vocab', 'x', 'known', T(1)); b.set('vocab', 'y', 'known', T(2));
  await a.flush(); await b.flush(); await a.sync(); await b.sync();
  assert.deepEqual(a.state.vocab, { x: 'known', y: 'known' });
  assert.deepEqual(b.state.vocab, a.state.vocab);
  console.log('✓ hai máy học hai phần khác nhau: hội tụ về cùng một kho');
}

// 3) Same entry: the LATER change wins, even if the other store's overall stamp is newer.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); const b = device(cloud, 'u');
  await a.sync(); await b.sync();
  a.set('star', 'w', true, T(1));                 // A stars at 1
  b.set('star', 'w', false, T(3));                // B unstars at 3 → B wins
  b.set('vocab', 'other', 'known', T(5));         // B changes something else much later (B's overall stamp = 5)
  await a.flush(); await b.flush(); await a.sync(); await b.sync();
  assert.equal(a.state.star.w, false); assert.equal(b.state.star.w, false);
  // reversed: if A changes later, A wins although B's overall stamp is newer
  a.set('star', 'w', true, T(6)); await a.flush(); await b.sync();
  assert.equal(b.state.star.w, true, 'sửa sau thắng, không phụ thuộc mốc của cả bản');
  console.log('✓ xung đột theo từng mục: sửa sau thắng, bỏ sao truyền được');
}

// 4) The next sync only pulls what is NEW.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); const b = device(cloud, 'u');
  for (let i = 0; i < 50; i++) a.set('vocab', `w${i}`, 'known', T(1));
  await a.sync(); await b.sync();
  const first = cloud.pulled;
  a.set('vocab', 'w-new', 'known', T(2)); await a.flush();
  await b.sync();
  assert.equal(cloud.pulled - first, 1, 'chỉ kéo đúng 1 doc mới, không kéo lại 50 doc');
  assert.equal(b.state.vocab['w-new'], 'known');
  console.log('✓ đồng bộ tăng dần: lần sau chỉ kéo phần mới (1 doc thay vì 51)');
}

// 5) Offline: stays dirty, uploads once back online.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); await a.sync();
  cloud.setOnline(false);
  a.set('vocab', 'x', 'known', T(1));
  const r = await a.flush();
  assert.ok(r.error); assert.deepEqual(Object.keys(a.meta.dirty), ['vocab/x']);
  cloud.setOnline(true);
  await a.flush();
  assert.deepEqual(a.meta.dirty, {});
  const b = device(cloud, 'u'); await b.sync();
  assert.equal(b.state.vocab.x, 'known');
  console.log('✓ mất mạng: giữ lại, có mạng thì tự lên');
}

// 6) A failed read does not overwrite the cloud.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); a.set('vocab', 'x', 'known', T(1)); await a.sync();
  const b = device(cloud, 'u'); b.set('vocab', 'x', 'unknown', T(0));
  cloud.setOnline(false);
  const r = await b.sync();
  assert.ok(r.error);
  cloud.setOnline(true);
  assert.equal(cloud.api('u') && (await cloud.api('u').pull(null)).state.vocab.x, 'known', 'cloud vẫn nguyên');
  console.log('✓ đọc hỏng thì không ghi đè cloud');
}

// 7) Another account on the same device → a first sync: two people's progress is not mixed.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'alice'); a.set('vocab', 'x', 'known', T(1)); await a.sync();
  const b = device(cloud, 'bob'); await b.sync();
  assert.deepEqual(b.state.vocab, {}, 'bob không thấy gì của alice');
  console.log('✓ mỗi tài khoản một kho riêng');
}

// 8) Exams: attempts on two devices are both kept.
{
  const cloud = fakeCloud();
  const a = device(cloud, 'u'); const b = device(cloud, 'u'); await a.sync(); await b.sync();
  a.set('exams', T(1), { id: T(1), correct: 100 }, T(1)); b.set('exams', T(2), { id: T(2), correct: 120 }, T(2));
  await a.flush(); await b.flush(); await a.sync(); await b.sync();
  assert.deepEqual(Object.keys(a.state.exams).sort(), [T(1), T(2)]);
  assert.deepEqual(Object.keys(b.state.exams).sort(), [T(1), T(2)]);
  console.log('✓ hai lượt thi ở hai máy: giữ đủ cả hai');
}

// 9) An item moved to another lesson keeps its progress: the key is only the id (no lesson).
{
  const doc = docsFor(setEntry({ ...EMPTY }, 'vocab', 'd1-v01', 'known', T(1)), ['vocab/d1-v01'])[0];
  assert.deepEqual(Object.keys(doc.data).sort(), ['status', 'statusAt', 'updatedAt']);
  console.log('✓ doc tiến độ không chứa buổi: chuyển item giữa các buổi không mất tiến độ');
}

// 10) Paged pull (web/features/progress/pullPages.js): all pages merged before the engine sees them.
/** Fake paged server over a doc list; `old` ignores `limit` and sends no `more`, like a server from before paging. */
function pagedServer(docs, { old = false, failOn = 0 } = {}) {
  const calls = [];
  const fetchPage = async (query) => {
    calls.push(query);
    if (failOn && calls.length === failOn) throw new Error('page failed');
    const from = query.page ? Number(query.page) : 0;
    const size = old ? docs.length : query.limit;
    const slice = docs.slice(from, from + size);
    const rows = { vocabulary: [], words: [], answers: [], dictation: [], exams: [] };
    for (const { collection, id, data } of slice) rows[collection].push({ id, ...data });
    if (old) return { state: stateFromDocs(rows), cursor: 'server-cursor' };
    const more = from + size < docs.length;
    return more ? { state: stateFromDocs(rows), more, page: String(from + size) } : { state: stateFromDocs(rows), more, cursor: 'last-cursor' };
  };
  return { calls, fetchPage };
}
const cloudDocs = [
  ...['a', 'b', 'c', 'd', 'e'].map((id) => ({ collection: 'vocabulary', id, data: { status: 'known', updatedAt: T(1) } })),
  ...['q1', 'q2', 'q3'].map((id) => ({ collection: 'answers', id, data: { picked: 'A', correct: true, tries: 1, updatedAt: T(1) } })),
];
const pushed = () => { const log = []; return { log, push: async (state, keys) => { log.push(...keys); } }; };

// 13) New web, new server, several pages, fresh device.
{
  const server = pagedServer(cloudDocs);
  const { log, push } = pushed();
  const r = await sync({ uid: 'u', state: { ...EMPTY, updatedAt: '' }, meta: { ...EMPTY_META }, pull: (cursor) => pullPages({ fetchPage: server.fetchPage, since: cursor, limit: 3 }), push });
  assert.equal(server.calls.length, 3, '8 docs, 3 per page → 3 calls');
  assert.deepEqual(server.calls.map((q) => [q.limit, q.page]), [[3, undefined], [3, '3'], [3, '6']]);
  assert.deepEqual(Object.keys(r.state.vocab).sort(), ['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual(Object.keys(r.state.listen).sort(), ['q1', 'q2', 'q3']);
  assert.equal(r.meta.cursor, 'last-cursor');
  assert.deepEqual(log, [], 'planPush saw the union of the pages: nothing to push');
  console.log('✓ kéo nhiều trang: gộp đủ rồi mới đưa cho engine, cursor của trang cuối, không đẩy lại gì');
}

// 14) A page fails: the pull throws and the stored cursor stays.
{
  const server = pagedServer(cloudDocs, { failOn: 2 });
  const { log, push } = pushed();
  const meta = { owner: 'u', cursor: 'old-cursor', dirty: {} };
  const r = await sync({ uid: 'u', state: { ...EMPTY, updatedAt: '' }, meta, pull: (cursor) => pullPages({ fetchPage: server.fetchPage, since: cursor, limit: 3 }), push });
  assert.ok(r.error);
  assert.equal(r.meta.cursor, 'old-cursor');
  assert.deepEqual(log, []);
  console.log('✓ trang 2 lỗi: báo lỗi, cursor giữ nguyên, không đẩy gì lên');
}

// 15) Old server: no `more` → one call, everything, the server's cursor.
{
  const server = pagedServer(cloudDocs, { old: true });
  const { push } = pushed();
  const r = await sync({ uid: 'u', state: { ...EMPTY, updatedAt: '' }, meta: { ...EMPTY_META }, pull: (cursor) => pullPages({ fetchPage: server.fetchPage, since: cursor, limit: 3 }), push });
  assert.equal(server.calls.length, 1);
  assert.equal(Object.keys(r.state.vocab).length, 5);
  assert.equal(r.meta.cursor, 'server-cursor');
  console.log('✓ server cũ không có more: gọi đúng 1 lần, lấy đủ, cursor của server');
}
