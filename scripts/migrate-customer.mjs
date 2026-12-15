#!/usr/bin/env node
// Rename the `leaderboard` collection to `customer`.
//
//   node scripts/migrate-customer.mjs --dry          only print what would be copied
//   node scripts/migrate-customer.mjs                COPY leaderboard/{uid} → customer/{uid} (merge)
//   node scripts/migrate-customer.mjs --delete-old   delete the old `leaderboard` collection
//
// Copy, not move: the old web build reads `leaderboard` until the new one is deployed,
// so deleting is a SEPARATE step, run after deploying and publishing the new
// firestore.rules. Safe to re-run: the copy merges and does not overwrite the
// preferences (lastPhase, locale, palette) learners have saved in `customer`.
//
// Needs a service account key at .cache/firebase-admin.json (see push-content.mjs).

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const KEY_PATH = path.resolve(import.meta.dirname, '..', '.cache', 'firebase-admin.json');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const deleteOld = args.includes('--delete-old');
const FIELDS = ['name', 'photo', 'score', 'updatedAt'];

if (!existsSync(KEY_PATH)) {
  console.error(`Thiếu service account key: ${path.relative(process.cwd(), KEY_PATH)}`);
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(await readFile(KEY_PATH, 'utf8'))) });
const store = getFirestore();

const old = await store.collection('leaderboard').get();
console.log(`leaderboard: ${old.size} doc`);

if (deleteOld) {
  const missing = [];
  for (const d of old.docs) if (!(await store.doc(`customer/${d.id}`).get()).exists) missing.push(d.id);
  if (missing.length) {
    console.error(`✖ ${missing.length} doc chưa có bên customer (${missing.slice(0, 5).join(', ')}…) — chạy bước chép trước.`);
    process.exit(1);
  }
  for (const d of old.docs) if (!dry) await d.ref.delete();
  console.log(`${dry ? '(dry) ' : ''}✓ đã xoá ${old.size} doc của collection leaderboard`);
} else {
  for (const d of old.docs) {
    const data = d.data();
    const copy = Object.fromEntries(FIELDS.filter((f) => data[f] !== undefined).map((f) => [f, data[f]]));
    console.log(`  leaderboard/${d.id} → customer/${d.id}  score=${copy.score}`);
    if (!dry) await store.doc(`customer/${d.id}`).set(copy, { merge: true });
  }
  console.log(dry ? '(dry: chưa ghi gì cả)' : `✓ đã chép ${old.size} doc sang customer`);
}
