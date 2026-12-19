#!/usr/bin/env node
// Checks content/<day>/*.json before it is trusted.
//
//   node scripts/validate-content.mjs           every lesson in days.json
//   node scripts/validate-content.mjs day-1     one lesson
//
// ERROR   = broken structure, the app will fail. Must fix.
// WARNING = unreviewed machine-generated data, or something still missing.

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { mediaChecker } from './lib/media.mjs';
import { isRewriteSet } from '../web/features/exercises/exerciseRules.js';
import { DAY_PREFIX, setPathFromId } from '../packages/shared/setPath.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const SCHEMA_VERSION = 1;

const errors = [];
const warns = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warns.push(`${where}: ${msg}`);

const readJson = async (p) => JSON.parse(await readFile(path.join(ROOT, p), 'utf8'));

/** An asset path in the JSON must point to a real file: on the CDN, or staged in public/assets. */
const hasMedia = await mediaChecker();
async function assetExists(url) {
  if (!url) return true;
  return hasMedia(url);
}

/**
 * Media must be on the CDN. A leftover "/assets/..." ref to a file that only exists in public/assets
 * means `npm run push-assets` was forgotten: that file does not exist in production.
 */
function checkNoLocalOnlyMediaRefs(file, data) {
  for (const ref of new Set(JSON.stringify(data).match(/"\/assets\/[^"]+"/g) || [])) {
    const url = JSON.parse(ref);
    if (existsSync(path.join(ROOT, 'web', 'public', url))) err(file, `chưa đẩy lên CDN: ${url} — chạy npm run push-assets rồi push-content`);
    else warn(file, `ref không có file ở đâu cả: ${url}`);
  }
}

function checkEnvelope(file, data, slug, expectedCollection) {
  if (data.schemaVersion !== SCHEMA_VERSION)
    err(file, `schemaVersion ${data.schemaVersion}, code đang ở ${SCHEMA_VERSION}`);
  if (data.day !== slug) err(file, `khai báo day="${data.day}" nhưng nằm trong folder ${slug}`);
  if (data.collection !== expectedCollection)
    err(file, `collection="${data.collection}", đáng lẽ "${expectedCollection}"`);
  if (!Array.isArray(data.items)) err(file, 'thiếu mảng items');
}

/** `id` must be globally unique: study progress is keyed on it. */
function checkIds(file, items, seen, depth = 'id') {
  for (const it of items) {
    if (!it.id) {
      err(file, `có item thiếu ${depth}`);
      continue;
    }
    if (seen.has(it.id)) err(file, `${depth} trùng: ${it.id}`);
    seen.add(it.id);
  }
}

/** A set's URL path is its id without `d<number>-`: the id must have that prefix and no two sets of a Day may share the path. */
function checkSetPaths(file, sets) {
  const byPath = new Map();
  for (const set of sets) {
    if (!set.id) continue;
    if (!DAY_PREFIX.test(set.id)) err(file, `${set.id} phải bắt đầu bằng d<số>- (phần còn lại là đường dẫn URL)`);
    const urlPath = setPathFromId(set.id);
    if (byPath.has(urlPath)) err(file, `${set.id} và ${byPath.get(urlPath)} cùng đường dẫn URL "${urlPath}"`);
    else byPath.set(urlPath, set.id);
  }
}

async function validateDay(slug) {
  const dir = `content/${slug}`;
  const seen = new Set();

  let day;
  try {
    day = await readJson(`${dir}/day.json`);
  } catch {
    err(dir, 'không đọc được day.json');
    return;
  }

  if (day.slug !== slug) err(`${dir}/day.json`, `slug="${day.slug}" khác tên folder`);
  if (!Array.isArray(day.collections)) {
    err(`${dir}/day.json`, 'thiếu mảng collections');
    return;
  }

  for (const name of day.collections) {
    const file = `${dir}/${name}.json`;
    let data;
    try {
      data = await readJson(file);
    } catch {
      err(file, 'day.json khai có collection này nhưng không đọc được file');
      continue;
    }

    checkEnvelope(file, data, slug, name);
    checkNoLocalOnlyMediaRefs(file, data);
    if (!Array.isArray(data.items)) continue;
    checkIds(file, data.items, seen);

    // --- per-collection checks ---
    if (name === 'vocabulary') {
      for (const v of data.items) {
        if (!v.word) err(file, `${v.id} thiếu word`);
        if (!v.meaningVi) err(file, `${v.id} thiếu meaningVi`);
        if (!(await assetExists(v.image))) err(file, `${v.id} ảnh không tồn tại: ${v.image}`);
      }
      const noImage = data.items.filter((v) => !v.image).length;
      if (noImage) warn(file, `${noImage} từ chưa có ảnh cho mặt sau thẻ`);
    }

    if (name === 'listening') {
      checkSetPaths(file, data.items);
      for (const set of data.items) {
        if (!(await assetExists(set.fullAudio)))
          err(file, `${set.id} fullAudio không tồn tại: ${set.fullAudio}`);
        if (!Array.isArray(set.questions)) {
          err(file, `${set.id} thiếu mảng questions`);
          continue;
        }
        checkIds(file, set.questions, seen, 'question id');

        if (![1, 2, 3, 4].includes(set.part)) err(file, `${set.id} part=${set.part}, phải là 1, 2, 3 hoặc 4`);
        const letters = Array.isArray(set.choices) ? set.choices : [];
        // Letters are listed on every set: Part 2 is A-C, the other Parts A-D or a shorter run from A.
        const listed = letters.join('');
        if (!(set.part === 2 ? listed === 'ABC' : ['AB', 'ABC', 'ABCD'].includes(listed)))
          err(file, `${set.id} choices=${JSON.stringify(set.choices)}: Part ${set.part} nhận ${set.part === 2 ? 'A/B/C' : 'A/B, A/B/C hoặc A/B/C/D'}`);

        for (const q of set.questions) {
          if (q.answer && !letters.includes(q.answer))
            err(file, `${q.id} answer="${q.answer}" không nằm trong ${letters.join('/')}`);
          if (q.options && Object.keys(q.options).join('') !== letters.join(''))
            err(file, `${q.id} options có ${Object.keys(q.options).join('/')}, bộ khai ${letters.join('/')}`);
          if (!(await assetExists(q.audio))) err(file, `${q.id} audio không tồn tại: ${q.audio}`);
          if (!(await assetExists(q.image))) err(file, `${q.id} ảnh không tồn tại: ${q.image}`);
        }
        // A set is either fully answered or not answered at all.
        const answered = set.questions.filter((q) => q.answer).length;
        if (answered > 0 && answered < set.questions.length)
          err(file, `${set.id} chỉ có answer cho ${answered}/${set.questions.length} câu — phải đủ hoặc không câu nào`);

        // Only Part 1 has a question photo; Parts 2/3 without one is correct.
        const noImage = set.questions.filter((q) => !q.image).length;
        if (noImage && set.showPhoto !== false && (set.part || 1) === 1)
          warn(file, `${set.title}: ${noImage} câu chưa gán ảnh đề bài`);
        // The transcript is both the script and the ANSWER used to grade dictation:
        // without it no set can be graded, not just multiple-choice ones.
        const noScript = set.questions.filter((q) => !q.transcript).length;
        const unsplit = set.questions.filter((q) => q.transcript?.raw).length;
        if (unsplit) warn(file, `${set.title}: ${unsplit} câu transcript còn dạng { raw }, chưa tách phương án`);
        // Part 3–4 question sets have printed options and need no transcript.
        if (noScript && !([3, 4].includes(set.part) && answered > 0))
          warn(file, `${set.title}: ${noScript} câu chưa có transcript (chưa chạy whisper)`);
      }
    }

    if (name === 'theory') {
      for (const b of data.items) {
        if (b.type !== 'table') continue;
        for (const [i, row] of (b.rows || []).entries()) {
          // Firestore rejects nested arrays, so a row must be { cells }.
          if (!Array.isArray(row?.cells)) err(file, `${b.id} dòng ${i + 1} phải có dạng { cells: [...] }`);
          else if (row.cells.length !== b.columns.length)
            err(file, `${b.id} dòng ${i + 1} có ${row.cells.length} ô, bảng có ${b.columns.length} cột`);
        }
      }
    }

    if (name === 'exercises') {
      checkSetPaths(file, data.items);
      for (const set of data.items) {
        if (set.part !== undefined && ![5, 6, 7].includes(set.part))
          err(file, `${set.id} part=${set.part}, bài tập chỉ nhận 5, 6, 7 hoặc không ghi part`);
        if (!Array.isArray(set.questions)) {
          err(file, `${set.id} thiếu mảng questions`);
          continue;
        }
        checkIds(file, set.questions, seen, 'question id');
        for (const q of set.questions) {
          if (!q.text) err(file, `${q.id} thiếu text`);
          if (!q.answer) err(file, `${q.id} thiếu answer`);
          if (!isRewriteSet(set) && !q.options?.[q.answer])
            err(file, `${q.id} answer="${q.answer}" không có trong options`);
        }
      }
    }

  }
}

// The views in content/<slug>/ must match the library before checking.
execFileSync(process.execPath, ['scripts/build-content.mjs'], { stdio: 'inherit' });

const index = await readJson('content/days.json');
const targets = process.argv[2] ? [process.argv[2]] : index.days;

for (const slug of targets) {
  if (!index.days.includes(slug))
    warn('content/days.json', `${slug} chưa được khai trong days.json — push-content toàn bộ sẽ bỏ qua buổi này`);
  await validateDay(slug);
}

for (const w of warns) console.log(`⚠  ${w}`);
for (const e of errors) console.log(`✖  ${e}`);

console.log(
  `\n${errors.length ? '✖' : '✓'} ${targets.join(', ')} — ${errors.length} lỗi, ${warns.length} cảnh báo`,
);
process.exit(errors.length ? 1 : 0);
