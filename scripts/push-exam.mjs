#!/usr/bin/env node
// Pushes the exams in content/exam/*.json to Firestore.
//
//   npm run push-exam              push every exam
//   npm run push-exam -- --dry     only print what would be written / deleted
//
// SEPARATE from push-content.mjs because exams belong to no lesson. In Firestore they
// have their own collection, BESIDE days/:
//
//   exam/<form>    one full 200-question test, e.g. exam/ets-full-1
//
// Firestore must MATCH the local content/exam/: any exam/ document without a file is
// deleted, as is exam-papers/ from the old layout (exams drawn from lesson exercises).
// Leaving them would mix old exams into the list.
//
// Needs a service account key, like push-content:
//   .cache/firebase-admin.json      (gitignored, NEVER commit it)

import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { clearContentCache, contentCacheClientFromEnv, reportCacheClear } from './lib/contentCache.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');
const EXAM_DIR = path.join(ROOT, 'content', 'exam');
const MAX_BYTES = 900_000; // Firestore rejects documents over 1 MB
const LEGACY_COLLECTIONS = ['exam-papers']; // old layout, no longer read

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));

async function main() {
  // Step 1: check inputs before touching the network.
  const dry = process.argv.includes('--dry');
  if (!existsSync(EXAM_DIR)) fail('Chưa có content/exam — chạy `npm run import-exam` trước.');
  if (!existsSync(KEY_PATH)) {
    fail(
      `Thiếu service account key: ${path.relative(ROOT, KEY_PATH)}\n\n` +
        'Lấy ở Firebase Console → Project settings → Service accounts →\n' +
        'Generate new private key, rồi lưu file JSON vào đúng đường dẫn trên.',
    );
  }

  // Step 2: read every exam in content/exam/. The key is the `form` field, not the file
  // name, so renaming a file does not create a duplicate exam in Firestore.
  const forms = [];
  for (const f of (await readdir(EXAM_DIR)).filter((x) => x.endsWith('.json'))) {
    const form = await readJson(path.join(EXAM_DIR, f));
    if (!form.form) fail(`${f} thiếu trường "form" — không biết ghi vào đâu`);
    const bytes = Buffer.byteLength(JSON.stringify(form));
    if (bytes > MAX_BYTES) fail(`${f} nặng ${(bytes / 1024).toFixed(0)} KB — sát giới hạn 1 MB của Firestore`);
    // A freshly imported exam has no audio yet: pushing it would leave Listening silent.
    const missingAudio = form.sets.flatMap((s) => s.questions.filter((q) => q.part <= 4 && !(q.audio || s.audio)));
    if (missingAudio.length) fail(`${f}: ${missingAudio.length} câu nghe chưa có audio — chạy \`npm run voice-exam -- ${form.form}\` trước`);
    forms.push({ file: f, form, bytes });
  }
  if (!forms.length) fail('content/exam không có đề nào.');

  // Step 3: connect (also with --dry: reading Firestore shows what would be deleted).
  initializeApp({ credential: cert(await readJson(KEY_PATH)) });
  const store = getFirestore();

  // Steps 4 and 5 may stop half way (network, quota); the Redis cache is cleared for every exam they reached.
  const touched = new Set();
  try {
    // Step 4: write each exam.
    for (const { file, form, bytes } of forms) {
      const n = form.sets.reduce((k, s) => k + s.questions.length, 0);
      console.log(`  ghi  exam/${form.form}  ← ${file}  (${form.title}, ${n} câu, ${(bytes / 1024).toFixed(0)} KB)`);
      touched.add(form.form);
      if (!dry) await store.doc(`exam/${form.form}`).set(form);
    }

    // Step 5: delete Firestore exams no longer in content/exam/, and the old collection.
    const keep = new Set(forms.map((f) => f.form.form));
    const stale = (await store.collection('exam').get()).docs.filter((d) => !keep.has(d.id));
    for (const name of LEGACY_COLLECTIONS) stale.push(...(await store.collection(name).get()).docs);
    for (const d of stale) {
      console.log(`  xoá  ${d.ref.path}`);
      if (d.ref.parent.id === 'exam') touched.add(d.id);
      if (!dry) await d.ref.delete();
    }
  } finally {
    if (!dry) reportCacheClear(await clearContentCache(contentCacheClientFromEnv(), { forms: [...touched] }));
  }

  console.log(dry ? '\n(--dry: chưa ghi, chưa xoá gì cả)' : '\n✓ Firestore đã khớp content/exam');
}

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

main().catch((e) => fail(e.message));
