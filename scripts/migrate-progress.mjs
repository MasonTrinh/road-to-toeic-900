#!/usr/bin/env node
// Move old progress into the flat per-item store (see packages/shared/progress/shape.js).
//
//   node scripts/migrate-progress.mjs --dry          only print what would be written
//   node scripts/migrate-progress.mjs                WRITE flat docs: vocabulary / answers / dictation / exams
//   node scripts/migrate-progress.mjs --delete-old   remove the old data (per-lesson docs + `day`/`set` fields)
//
// Old data comes in two forms:
//   1. progress/{uid}/days/{slug}   one doc with everything for a lesson (vocab, star, listen, dictation, exams)
//   2. progress/{uid}/vocabulary|answers|exams/{id}  flat docs that have `day` and no `syncedAt`
//
// Per user: merge both sources ENTRY by entry (same rules as the app, packages/shared/progress/merge.js), then write
// flat docs with `syncedAt`, which other devices use to pull only new data. Only docs that differ are written,
// so re-running is safe and no device has to pull everything again. Re-run right after deploying to catch
// what the old build wrote meanwhile. --delete-old refuses to run while anything is still uncopied.
//
// Needs a service account key at .cache/firebase-admin.json (see push-content.mjs).

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { EMPTY, mergeDay } from '../packages/shared/progress/merge.js';
import { allKeys, docsFor, stateFromDocs } from '../packages/shared/progress/shape.js';

const KEY_PATH = path.resolve(import.meta.dirname, '..', '.cache', 'firebase-admin.json');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const deleteOld = args.includes('--delete-old');
const BUCKETS = ['vocab', 'star', 'listen', 'dictation', 'exams'];
const FLAT = ['vocabulary', 'answers', 'dictation', 'exams'];

if (!existsSync(KEY_PATH)) {
  console.error(`Thiếu service account key: ${path.relative(process.cwd(), KEY_PATH)}`);
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(await readFile(KEY_PATH, 'utf8'))) });
const store = getFirestore();

/** Per-lesson docs (old format) → flat store. Each entry takes its lesson's stamp. */
function fromLegacyDays(dayDocs) {
  let state = { ...EMPTY, updatedAt: '' };
  for (const day of dayDocs) {
    const at = {};
    for (const b of BUCKETS) for (const id of Object.keys(day[b] || {})) at[`${b}/${id}`] = day.updatedAt || '';
    state = mergeDay(state, { ...EMPTY, ...day, at });
  }
  return state;
}

const same = (existing, target) => existing && existing.syncedAt && Object.entries(target).every(([k, v]) => JSON.stringify(existing[k]) === JSON.stringify(v));

const writes = [];
const stale = []; // flat docs still carrying old fields (day, set)
let users = 0;
let legacyDocs = 0;

for (const userRef of await store.collection('progress').listDocuments()) {
  users += 1;
  const uid = userRef.id;
  const dayDocs = (await userRef.collection('days').get()).docs;
  legacyDocs += dayDocs.length;

  const existing = {};
  const rows = {};
  for (const name of FLAT) {
    const snap = await userRef.collection(name).get();
    existing[name] = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
    rows[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    for (const d of snap.docs) if ('day' in d.data() || 'set' in d.data()) stale.push(d.ref);
  }

  const merged = mergeDay(fromLegacyDays(dayDocs.map((d) => d.data())), stateFromDocs(rows));
  for (const { collection, id, data } of docsFor(merged, allKeys(merged))) {
    if (same(existing[collection]?.[id], data)) continue;
    writes.push({ ref: userRef.collection(collection).doc(id), data, uid, collection });
  }
}

console.log(`${users} người, ${legacyDocs} doc theo buổi (dạng cũ)`);

if (deleteOld) {
  if (writes.length) {
    console.error(`✖ còn ${writes.length} doc chưa chép sang dạng mới — chạy bước chép trước.`);
    process.exit(1);
  }
  let n = 0;
  for (const userRef of await store.collection('progress').listDocuments()) {
    for (const d of (await userRef.collection('days').get()).docs) { n += 1; if (!dry) await d.ref.delete(); }
  }
  for (const ref of stale) if (!dry) await ref.update({ day: FieldValue.delete(), set: FieldValue.delete() });
  console.log(`${dry ? '(dry) ' : ''}✓ đã xoá ${n} doc theo buổi, gỡ trường cũ khỏi ${stale.length} doc phẳng`);
} else {
  const by = writes.reduce((acc, w) => ({ ...acc, [w.collection]: (acc[w.collection] || 0) + 1 }), {});
  console.log(`cần ghi: ${JSON.stringify(by)} (${writes.length} doc)`);
  if (!dry) {
    const writer = store.bulkWriter();
    for (const w of writes) writer.set(w.ref, { ...w.data, syncedAt: FieldValue.serverTimestamp() }, { merge: true });
    await writer.close();
  }
  console.log(dry ? '(--dry: chưa ghi gì)' : `✓ đã ghi ${writes.length} doc`);
}
