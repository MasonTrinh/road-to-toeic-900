#!/usr/bin/env node
// ONE-OFF: converts dictation progress from the old shape (three boxes per question, each
// holding the part after a given subject) to the new one (ONE box per question, whole sentence).
//
//   node scripts/migrate-dictation.mjs           preview, writes NOTHING
//   node scripts/migrate-dictation.mjs --write   really write
//
// Example of one converted question:
//   old  ["typing on the keyboard", "sitting at his desk", "wearing gloves"]
//        + prompts ["He's", "He's", "He's"]
//   new  ["He's typing on the keyboard. He's sitting at his desk. He's wearing gloves."]
//
// Edits only the legacy per-day docs `progress/{uid}/days/{slug}` in Firestore, not localStorage.
// The app no longer reads those docs; migrate-progress.mjs copies them into the current ones.
//
// SAFETY: the conversion is idempotent (running again does no more harm), and a backup is
// always written to .cache/ before anything is changed.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { checkLine, spokenText } from '../web/features/listening/dictation.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const KEY_PATH = path.join(ROOT, '.cache', 'firebase-admin.json');
const write = process.argv.includes('--write');

const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));
const norm = (s) => (s || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

/**
 * Joins the old boxes of one question into one string.
 *
 * Returns null when nothing needs touching (already the new shape, or empty). null rather
 * than the old string lets the caller tell "converted" from "nothing to do".
 */
export function toSingleLine(lines, prompts) {
  if (!Array.isArray(lines) || !lines.length) return null;
  if (!lines.some((l) => norm(l))) return null;

  // A single box already starting with the given subject counts as the new shape: leave
  // it. This keeps a second run from stacking the subject again.
  if (lines.length === 1 && prompts[0]?.prefix) {
    const only = norm(lines[0]);
    if (only.toLowerCase().startsWith(norm(prompts[0].prefix).toLowerCase())) return null;
  }

  const parts = [];
  lines.forEach((raw, i) => {
    const body = norm(raw);
    if (!body) return; // drop an empty box, do not produce "He's ."

    const prefix = norm(prompts[i]?.prefix || '');
    const suffix = norm(prompts[i]?.suffix || '');

    // The learner may have typed the subject into the box too: do not double it.
    const hasPrefix = prefix && body.toLowerCase().startsWith(prefix.toLowerCase());

    // The given subject already contains the verb ("He's" = "He is"), but many boxes were
    // typed as if the subject were just "He": joining gives "He's is typing".
    // Drop the extra verb at the start of the typed part.
    let tail = body;
    if (!hasPrefix) {
      if (/'s$/i.test(prefix)) tail = tail.replace(/^is\s+/i, '');
      else if (/'re$/i.test(prefix)) tail = tail.replace(/^are\s+/i, '');
    }

    let sentence = hasPrefix || !prefix ? body : `${prefix} ${tail}`;
    if (suffix && !sentence.toLowerCase().endsWith(suffix.toLowerCase())) {
      sentence = `${sentence} ${suffix}`;
    }
    if (!/[.!?]$/.test(sentence)) sentence += '.';
    parts.push(sentence);
  });

  return parts.length ? parts.join(' ') : null;
}

/**
 * Turns class notes into dictation text.
 *
 * Multiple-choice sets without an official key used to be a free notes box, typed as
 * "A. sentence / B. sentence / …" plus a line with just the letter of the chosen option.
 * The box is now a graded DICTATION box, so the option markers must go, or every word
 * shifts and every question grades as wrong.
 *
 * Returns { text, boLai } where `boLai` holds the chosen letters, deliberately printed
 * for the user: grading no longer uses them but they are still the learner's work.
 */
export function cleanNote(lines) {
  const raw = (lines || []).join('\n');
  if (!raw.trim()) return null;

  const rows = raw.split('\n').map(norm).filter(Boolean);
  // Already cleaned: one line, with no leading "A." marker.
  if (rows.length === 1 && !/^[A-D][.)]\s/i.test(rows[0])) return null;

  const boLai = [];
  const parts = [];

  for (const row of rows) {
    if (/^[A-D]$/i.test(row)) {
      boLai.push(row.toUpperCase()); // a letter-only line = the chosen option
      continue;
    }
    const body = norm(row.replace(/^[A-D][.)]\s*/i, ''));
    if (!body) continue;
    parts.push(/[.!?]$/.test(body) ? body : `${body}.`);
  }

  return parts.length ? { text: parts.join(' '), boLai } : null;
}

/**
 * questionId → { prompts, transcript, kieu }.
 *   kieu "chep"   mode="dictation" set, three boxes to join into one
 *   kieu "ghichu" multiple-choice set without a key, A–D markers to strip
 */
async function dictationQuestions() {
  const index = await readJson(path.join(ROOT, 'content', 'days.json'));
  const map = new Map();

  for (const slug of index.days) {
    const file = path.join(ROOT, 'content', 'library', 'listening', `${slug}.json`);
    if (!existsSync(file)) continue;
    const data = await readJson(file);
    for (const set of data.items) {
      const kieu = set.mode === 'dictation' ? 'chep' : set.questions.every((q) => q.answer) ? null : 'ghichu';
      if (!kieu) continue;
      for (const q of set.questions)
        map.set(q.id, { prompts: q.prompts || [], transcript: q.transcript, kieu });
    }
  }
  return map;
}

if (!existsSync(KEY_PATH)) {
  console.error(`✖  Thiếu ${path.relative(ROOT, KEY_PATH)} — xem README mục "Getting started".`);
  process.exit(1);
}

const questions = await dictationQuestions();
console.log(`Nắm được prompts của ${questions.size} câu chép.\n`);

initializeApp({ credential: cert(await readJson(KEY_PATH)) });
const db = getFirestore();

const backup = {};
const plan = [];

for (const user of await db.collection('progress').listDocuments()) {
  for (const daySnap of (await user.collection('days').get()).docs) {
    const data = daySnap.data();
    backup[`${user.id}/${daySnap.id}`] = data;

    const dict = data.dictation || {};
    const changes = {};
    const graded = {};
    const boLai = {};

    for (const [qid, lines] of Object.entries(dict)) {
      // Multiple-choice sets WITH an official key are not in the map: their box is a
      // new dictation box with nothing typed the old way, so nothing to convert.
      if (!questions.has(qid)) continue;
      const q = questions.get(qid);

      let merged = null;
      if (q.kieu === 'chep') {
        merged = toSingleLine(lines, q.prompts);
      } else {
        const done = cleanNote(lines);
        if (done) {
          merged = done.text;
          if (done.boLai.length) boLai[qid] = done.boLai;
        }
      }

      if (merged !== null) {
        changes[qid] = [merged];
        // Work that was right must still grade "correct" after conversion, otherwise
        // the migration has destroyed the learner's work.
        graded[qid] = checkLine(merged, spokenText(q.transcript)).status;
      }
    }

    if (Object.keys(changes).length) {
      plan.push({ ref: daySnap.ref, uid: user.id, day: daySnap.id, changes, graded, boLai, before: dict });
    }
  }
}

if (!plan.length) {
  console.log('✓ Không có gì để chuyển — mọi tiến độ đã ở dạng mới.');
  process.exit(0);
}

for (const p of plan) {
  console.log(`${p.uid.slice(0, 8)}… / ${p.day} — ${Object.keys(p.changes).length} câu`);
  for (const [qid, [after]] of Object.entries(p.changes)) {
    console.log(`   ${qid}  ${p.graded[qid] === 'correct' ? '✓ chấm ra ĐÚNG' : '· vốn đã sai từ trước'}`);
    console.log(`     cũ  ${JSON.stringify(p.before[qid])}`);
    console.log(`     mới "${after}"`);
    // Print instead of swallowing: grading ignores it but it is still their work.
    if (p.boLai?.[qid]) console.log(`     ⚠ bỏ lại phương án đã chọn: ${p.boLai[qid].join(', ')}`);
  }
  console.log('');
}

const total = plan.reduce((n, p) => n + Object.keys(p.changes).length, 0);
const ok = plan.reduce(
  (n, p) => n + Object.values(p.graded).filter((s) => s === 'correct').length,
  0,
);
console.log(`Trong ${total} câu, ${ok} câu sau khi chuyển sẽ chấm ra ĐÚNG.\n`);

if (!write) {
  console.log(`Xem trước: sẽ đổi ${total} câu ở ${plan.length} document.`);
  console.log('Chạy lại với --write để ghi thật.');
  process.exit(0);
}

await mkdir(path.join(ROOT, '.cache'), { recursive: true });
const backupPath = path.join(ROOT, '.cache', `progress-backup-${Date.now()}.json`);
await writeFile(backupPath, `${JSON.stringify(backup, null, 2)}\n`);
console.log(`Sao lưu nguyên trạng: ${path.relative(ROOT, backupPath)}`);

// A fresh updatedAt marks this copy as newer; the merge uses it for items with no `at` stamp of their own.
const stamp = new Date().toISOString();

for (const p of plan) {
  await p.ref.set(
    { dictation: { ...p.before, ...p.changes }, updatedAt: stamp },
    { merge: true },
  );
  console.log(`✓ ${p.uid.slice(0, 8)}… / ${p.day}`);
}

console.log(`\n✓ Đã chuyển ${total} câu ở ${plan.length} document.`);
process.exit(0);
