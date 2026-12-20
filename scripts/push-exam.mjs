#!/usr/bin/env node
// Pushes the exams in content/exam/*.json to Firestore.
//
//   npm run push-exam                         push every changed exam, delete exams that have no file any more
//   npm run push-exam -- 2023-test-3          push one exam (forced), delete nothing else
//   npm run push-exam -- --dry                only print what would be written / deleted (still READS Firestore)
//   npm run push-exam -- --force              rewrite exams even when unchanged
//   npm run push-exam -- --max-writes=18000   stop before an exam that would pass this many writes (default below)
//
// SEPARATE from push-content.mjs because exams belong to no lesson. Each exam is stored like a lesson
// (scripts/lib/examItems.mjs, docs/data-model.md):
//
//   listening/<set id>, exercises/<set id>   one document per question set, with `exam: <form>` and no day
//   examManifests/<form>                     the set ids in paper order + a hash of the paper (written LAST)
//   exam/<form>                              the whole 200-question paper: the one document the app reads
//
// An exam whose manifest hash equals the local paper is skipped (0 writes), so a run stopped by the Spark quota
// (20,000 writes a day) or a network error is simply run again. Deleting only ever touches ids listed in that exam's
// own previous manifest and starting with "<form>-p": lesson items are never queried, never deleted.
// Exams on Firestore without a local file are deleted (bundle, manifest, items), as is the legacy exam-papers/.
//
// Needs a service account key, like push-content:
//   .cache/firebase-admin.json      (gitignored, NEVER commit it)

import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { clearContentCache, contentCacheClientFromEnv, reportCacheClear } from './lib/contentCache.mjs';
import {
  EXAM_BUNDLE_COLLECTION,
  EXAM_MANIFEST_COLLECTION,
  examDocumentsOf,
  isItemOfForm,
  manifestItemPaths,
  staleExamItemPaths,
} from './lib/examItems.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');
const EXAM_DIR = path.join(ROOT, 'content', 'exam');
const MAX_BYTES = 900_000; // Firestore rejects documents over 1 MB
const LEGACY_COLLECTIONS = ['exam-papers']; // old layout, no longer read
/** Below Spark's 20,000 writes a day, leaving room for learners' progress sync on the same day. */
const DEFAULT_MAX_WRITES = 18_000;
const WRITES_PER_EXAM_BESIDES_ITEMS = 2; // the bundle and the manifest
const BYTES_PER_KILOBYTE = 1024;
const LAST_LISTENING_PART = 4;

/**
 * A JSON file, parsed.
 * @param {string} filePath - e.g. content/exam/2023-test-3.json
 * @returns {Promise<unknown>} its value; throws when the file is missing or not JSON
 */
const readJson = async (filePath) => JSON.parse(await readFile(filePath, 'utf8'));

main().catch((error) => fail(error.message));

/**
 * Checks the local exams, then pushes them within the write budget and deletes what has no file any more.
 * @returns {Promise<void>} exits with 1 on a local problem; a stop for the budget sets exit code 1 too
 */
async function main() {
  const options = readOptions();
  if (!existsSync(EXAM_DIR)) fail('Chưa có content/exam — chạy `npm run import-exam` trước.');
  if (!existsSync(KEY_PATH)) {
    fail(
      `Thiếu service account key: ${path.relative(ROOT, KEY_PATH)}\n\n` +
        'Lấy ở Firebase Console → Project settings → Service accounts →\n' +
        'Generate new private key, rồi lưu file JSON vào đúng đường dẫn trên.',
    );
  }
  const localForms = await readLocalForms();
  const forms = options.onlyForm ? localForms.filter(({ form }) => form.form === options.onlyForm) : localForms;
  if (!forms.length)
    fail(options.onlyForm ? `content/exam không có đề ${options.onlyForm}.` : 'content/exam không có đề nào.');

  // Connect also with --dry: reading Firestore shows what would be skipped or deleted.
  initializeApp({ credential: cert(await readJson(KEY_PATH)) });
  const store = getFirestore();
  const budget = { left: options.maxWrites, stoppedAt: null };
  const touchedForms = new Set();
  try {
    for (const entry of forms) {
      await pushForm(
        store,
        entry,
        { ...options, force: options.force || Boolean(options.onlyForm) },
        budget,
        touchedForms,
      );
      if (budget.stoppedAt) break;
    }
    if (!options.onlyForm && !budget.stoppedAt) {
      const keptForms = new Set(localForms.map(({ form }) => form.form));
      for (const formId of await deleteRemovedForms(store, keptForms, options.dry, budget)) touchedForms.add(formId);
      await deleteLegacyCollections(store, options.dry);
    }
  } finally {
    if (!options.dry)
      reportCacheClear(await clearContentCache(contentCacheClientFromEnv(), { forms: [...touchedForms] }));
  }
  reportEnd(options, budget);
}

/**
 * The command line, read once.
 * @returns {{ dry: boolean, force: boolean, onlyForm: string | undefined, maxWrites: number }} e.g. { dry: true, onlyForm: "2023-test-3" }
 */
function readOptions() {
  const commandArguments = process.argv.slice(2);
  const maxWritesArgument = commandArguments.find((argument) => argument.startsWith('--max-writes='));
  const maxWrites = maxWritesArgument ? Number(maxWritesArgument.split('=')[1]) : DEFAULT_MAX_WRITES;
  if (!Number.isInteger(maxWrites) || maxWrites <= 0)
    fail(`--max-writes phải là số nguyên dương, nhận "${maxWritesArgument}"`);
  return {
    dry: commandArguments.includes('--dry'),
    force: commandArguments.includes('--force'),
    onlyForm: commandArguments.find((argument) => !argument.startsWith('--')),
    maxWrites,
  };
}

/**
 * Every exam in content/exam/, checked: has a form id, fits in a document, has its listening audio.
 * The key is the `form` field, not the file name, so renaming a file does not create a duplicate exam in Firestore.
 * @returns {Promise<Array<{ file: string, form: object, bytes: number }>>} one entry per file
 */
async function readLocalForms() {
  const forms = [];
  for (const file of (await readdir(EXAM_DIR)).filter((name) => name.endsWith('.json'))) {
    const form = await readJson(path.join(EXAM_DIR, file));
    if (!form.form) fail(`${file} thiếu trường "form" — không biết ghi vào đâu`);
    const bytes = Buffer.byteLength(JSON.stringify(form));
    if (bytes > MAX_BYTES) fail(`${file} nặng ${kilobytes(bytes)} KB — sát giới hạn 1 MB của Firestore`);
    // A freshly imported exam has no audio yet: pushing it would leave Listening silent.
    const missingAudio = form.sets.flatMap((set) =>
      set.questions.filter((question) => question.part <= LAST_LISTENING_PART && !(question.audio || set.audio)),
    );
    if (missingAudio.length)
      fail(
        `${file}: ${missingAudio.length} câu nghe chưa có audio — chạy \`npm run voice-exam -- ${form.form}\` trước`,
      );
    forms.push({ file, form, bytes });
  }
  return forms;
}

/**
 * Pushes one exam: its items, then the deletion of sets it no longer has, the bundle and, last, the manifest.
 * A failure before the manifest leaves the old hash, so the next run pushes this exam again.
 * @param {import('firebase-admin/firestore').Firestore} store - the database
 * @param {{ file: string, form: object, bytes: number }} entry - one local exam
 * @param {{ dry: boolean, force: boolean }} options - from readOptions
 * @param {{ left: number, stoppedAt: string | null }} budget - writes left; set stoppedAt to stop the run
 * @param {Set<string>} touchedForms - gets this form id before the first write, so even a failed write clears its cache
 * @returns {Promise<void>}
 * @throws {Error} when a write fails
 */
async function pushForm(store, { file, form, bytes }, { dry, force }, budget, touchedForms) {
  const { items, manifest, bundle } = examDocumentsOf(form);
  const previousManifest = await readDocumentData(store, `${EXAM_MANIFEST_COLLECTION}/${form.form}`);
  if (!force && previousManifest?.sourceHash === manifest.sourceHash) {
    console.log(`  giữ  exam/${form.form}  (không đổi)`);
    return;
  }
  const stalePaths = staleExamItemPaths(previousManifest, manifest);
  const writes = items.length + stalePaths.length + WRITES_PER_EXAM_BESIDES_ITEMS;
  if (writes > budget.left) {
    budget.stoppedAt = form.form;
    return;
  }
  budget.left -= writes;
  const questionCount = form.sets.reduce((count, set) => count + set.questions.length, 0);
  console.log(
    `  ghi  exam/${form.form}  ← ${file}  (${form.title}, ${questionCount} câu, ${kilobytes(bytes)} KB) + ${items.length} bộ, xoá ${stalePaths.length} bộ cũ`,
  );
  if (dry) return;
  touchedForms.add(form.form);
  await writeAll(store, [
    ...items.map(({ path: itemPath, item }) => ({ path: itemPath, data: item })),
    ...stalePaths.map((stalePath) => ({ path: stalePath, data: null })),
    { path: `${EXAM_BUNDLE_COLLECTION}/${form.form}`, data: bundle },
  ]);
  await store.doc(`${EXAM_MANIFEST_COLLECTION}/${form.form}`).set(manifest);
}

/**
 * Deletes the exams Firestore has but content/exam/ does not: their items (from their own manifest), manifest and bundle.
 * @param {import('firebase-admin/firestore').Firestore} store - the database
 * @param {Set<string>} keptForms - form ids that have a local file
 * @param {boolean} dry - print only
 * @param {{ left: number, stoppedAt: string | null }} budget - writes left
 * @returns {Promise<string[]>} the form ids deleted (or that would be)
 */
async function deleteRemovedForms(store, keptForms, dry, budget) {
  const remoteForms = new Set([
    ...(await store.collection(EXAM_BUNDLE_COLLECTION).listDocuments()).map((reference) => reference.id),
    ...(await store.collection(EXAM_MANIFEST_COLLECTION).listDocuments()).map((reference) => reference.id),
  ]);
  const deleted = [];
  for (const formId of [...remoteForms].filter((remoteForm) => !keptForms.has(remoteForm))) {
    const manifest = await readDocumentData(store, `${EXAM_MANIFEST_COLLECTION}/${formId}`);
    const itemPaths = manifest ? manifestItemPaths(manifest).filter((itemPath) => isItemOfForm(itemPath, formId)) : [];
    const paths = [...itemPaths, `${EXAM_BUNDLE_COLLECTION}/${formId}`, `${EXAM_MANIFEST_COLLECTION}/${formId}`];
    if (paths.length > budget.left) {
      budget.stoppedAt = formId;
      break;
    }
    budget.left -= paths.length;
    console.log(`  xoá  exam/${formId}  + ${itemPaths.length} bộ của đề`);
    deleted.push(formId);
    if (!dry)
      await writeAll(
        store,
        paths.map((deletedPath) => ({ path: deletedPath, data: null })),
      );
  }
  return deleted;
}

/**
 * Deletes every document of the old exam collections.
 * @param {import('firebase-admin/firestore').Firestore} store - the database
 * @param {boolean} dry - print only
 * @returns {Promise<void>}
 */
async function deleteLegacyCollections(store, dry) {
  for (const name of LEGACY_COLLECTIONS) {
    for (const reference of await store.collection(name).listDocuments()) {
      console.log(`  xoá  ${reference.path}`);
      if (!dry) await reference.delete();
    }
  }
}

/**
 * Writes (data) or deletes (data null) documents with one BulkWriter and waits for every one of them.
 * @param {import('firebase-admin/firestore').Firestore} store - the database
 * @param {Array<{ path: string, data: object | null }>} operations - e.g. { path: "listening/2023-test-3-p1-1", data: {...} }
 * @returns {Promise<void>}
 * @throws {Error} naming how many operations failed and the first error
 */
async function writeAll(store, operations) {
  const writer = store.bulkWriter();
  const results = operations.map(({ path: documentPath, data }) =>
    data === null ? writer.delete(store.doc(documentPath)) : writer.set(store.doc(documentPath), data),
  );
  await writer.close();
  const failures = (await Promise.allSettled(results)).filter((result) => result.status === 'rejected');
  if (failures.length)
    throw new Error(`${failures.length}/${operations.length} lệnh ghi lỗi, ví dụ: ${failures[0].reason.message}`);
}

/**
 * One document's data.
 * @param {import('firebase-admin/firestore').Firestore} store - the database
 * @param {string} documentPath - e.g. "examManifests/2023-test-3"
 * @returns {Promise<object | null>} null when the document does not exist (an exam pushed for the first time)
 */
async function readDocumentData(store, documentPath) {
  const snapshot = await store.doc(documentPath).get();
  return snapshot.exists ? snapshot.data() : null;
}

/**
 * The last lines: done, or stopped for the write budget with what to run next.
 * @param {{ dry: boolean }} options - from readOptions
 * @param {{ left: number, stoppedAt: string | null }} budget - after the run
 * @returns {void} sets exit code 1 when the run stopped early
 */
function reportEnd({ dry }, budget) {
  if (budget.stoppedAt) {
    console.log(
      `\n⏸ dừng trước exam/${budget.stoppedAt}: hết ngân sách ghi (còn ${budget.left}). Mai chạy lại cùng lệnh: đề đã đẩy sẽ được bỏ qua.`,
    );
    process.exitCode = 1;
  }
  console.log(
    dry ? '\n(--dry: chưa ghi, chưa xoá gì cả)' : budget.stoppedAt ? '' : '\n✓ Firestore đã khớp content/exam',
  );
}

/**
 * A byte count in whole kilobytes, for the log.
 * @param {number} bytes - e.g. 143360
 * @returns {string} e.g. "140"
 */
function kilobytes(bytes) {
  return (bytes / BYTES_PER_KILOBYTE).toFixed(0);
}

/**
 * Prints the problem and stops the command.
 * @param {string} message - in Vietnamese, for the owner
 * @returns {never}
 */
function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}
