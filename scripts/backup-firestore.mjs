#!/usr/bin/env node
// Backs up all of Firestore plus the content/ folder to this machine, before changing the data structure.
//
//   node scripts/backup-firestore.mjs            → .cache/backup-<date>/ (firestore.json + content/)
//
// content/ is not in git (copyrighted material), so this is the only copy besides Firestore.
// Needs a service account key at .cache/firebase-admin.json (see push-content.mjs).

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const ROOT = path.resolve(import.meta.dirname, '..');
const KEY = path.join(ROOT, '.cache', 'firebase-admin.json');
if (!existsSync(KEY)) { console.error('Thiếu .cache/firebase-admin.json'); process.exit(1); }
initializeApp({ credential: cert(JSON.parse(readFileSync(KEY, 'utf8'))) });
const store = getFirestore();

const out = path.join(ROOT, '.cache', `backup-${new Date().toISOString().slice(0, 10)}`);
mkdirSync(out, { recursive: true });

/** Runs in parallel, at most `n` at a time. */
async function pool(items, n, fn) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (next < items.length) { const i = next++; results[i] = await fn(items[i]); }
  }));
  return results;
}

/** Reads a document and all its subcollections, recursively. */
async function dump(ref) {
  const [snap, subs] = await Promise.all([ref.get(), ref.listCollections()]);
  const node = { data: snap.exists ? snap.data() : null, collections: {} };
  for (const sub of subs) node.collections[sub.id] = await dumpCollection(sub);
  return node;
}
async function dumpCollection(col) {
  const refs = await col.listDocuments();
  const nodes = await pool(refs, 16, dump);
  return Object.fromEntries(refs.map((r, i) => [r.id, nodes[i]]));
}

// content/ first: it is not in git, so this is the only copy besides Firestore.
if (existsSync(path.join(ROOT, 'content'))) {
  cpSync(path.join(ROOT, 'content'), path.join(out, 'content'), { recursive: true });
  console.log('  content/ đã chép');
}

const dumped = {};
for (const col of await store.listCollections()) {
  dumped[col.id] = await dumpCollection(col);
  console.log(`  ${col.id}: ${Object.keys(dumped[col.id]).length} doc`);
}
writeFileSync(path.join(out, 'firestore.json'), JSON.stringify(dumped));
console.log(`✓ đã sao lưu vào ${path.relative(ROOT, out)}`);
